"""FURS_UA — scripts/catalog.py + research/raw/*.jpg → src/data/catalog.json + public/images/{p,ed}/*.webp

Run: ~/Desktop/nudes/research/.venv/bin/python -I scripts/build.py   (after scripts/frames.py)
Existing WebPs are kept (so raw photos can be deleted after a build).
"""
import json
import os
import sys

from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import catalog  # noqa: E402

RAW = os.path.join(ROOT, "research", "raw")
OUT_P = os.path.join(ROOT, "public", "images", "p")
OUT_ED = os.path.join(ROOT, "public", "images", "ed")
os.makedirs(OUT_P, exist_ok=True)
os.makedirs(OUT_ED, exist_ok=True)

FOCUS = getattr(catalog, "FOCUS", {})
CROP = getattr(catalog, "CROP", {})
PAD = getattr(catalog, "PAD", {})


def crop34(im, fx=0.5, win=None):
    """crop to 3:4 — inside an optional vertical window (top, height) that keeps burned-in captions out"""
    w, h = im.size
    if win:
        top, hh = win
        y0, y1 = round(h * top), round(h * (top + hh))
        nh = y1 - y0
        nw = round(nh * 3 / 4)
        if nw <= w:
            x = min(max(0, round(w * fx - nw / 2)), w - nw)
            return im.crop((x, y0, x + nw, y1))
        im = im.crop((0, y0, w, y1))
        w, h = im.size
    if w / h > 3 / 4:
        nw = round(h * 3 / 4)
        x = min(max(0, round(w * fx - nw / 2)), w - nw)
        return im.crop((x, 0, x + nw, h))
    nh = round(w * 4 / 3)
    y = max(0, round((h - nh) * 0.35))
    return im.crop((0, y, w, y + nh))


def pad34(im, win):
    """fit a product shot onto a white 3:4 canvas (nothing cut)"""
    w, h = im.size
    top, hh = win
    im = im.crop((0, round(h * top), w, round(h * (top + hh))))
    w, h = im.size
    cw = max(w, round(h * 3 / 4)) + 80
    ch = round(cw * 4 / 3)
    bg = Image.new("RGB", (cw, ch), (255, 255, 255))
    bg.paste(im, ((cw - w) // 2, (ch - h) // 2))
    return bg


missing = []


def export(pid, out_dir, size, q):
    dst = os.path.join(out_dir, f"{pid}.webp")
    if os.path.exists(dst):
        return True
    src = os.path.join(RAW, f"{pid}.jpg")
    if not os.path.exists(src):
        missing.append(pid)
        return False
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    im = pad34(im, PAD[pid]) if pid in PAD else crop34(im, FOCUS.get(pid, 0.5), CROP.get(pid))
    if im.width > size[0]:
        im = im.resize(size, Image.LANCZOS)
    im.save(dst, "WEBP", quality=q, method=6)
    return True


products = []
for p in catalog.PRODUCTS:
    colors = []
    for name, hexv, photos in p["colors"]:
        # originals from the client's Telegram group (g<id>, 12–26 MP) are exported larger for sharp retina cards
        ok = [x for x in photos if (export(x, OUT_P, (1200, 1600), 86) if x.startswith("g") else export(x, OUT_P, (960, 1280), 82))]
        colors.append({"name": name, "hex": hexv, "photos": ok})
    products.append(
        {
            "slug": p["slug"],
            "name": p["name"],
            "category": p["category"],
            "status": p["status"],
            "sizes": p["sizes"],
            "lead": p["lead"],
            "details": p["details"],
            "colors": colors,
            "photos": [x for c in colors for x in c["photos"]],
            "price": p.get("price"),
            "was": p.get("was"),
            "source": p["source"],
            "date": p["date"],
            "isNew": p.get("new", False),
        }
    )

for pid in catalog.ED:
    export(pid, OUT_ED, (1350, 1800), 82)

slugs = [p["slug"] for p in products]
assert len(slugs) == len(set(slugs)), "duplicate slug"

with open(os.path.join(ROOT, "src", "data", "catalog.json"), "w", encoding="utf-8") as f:
    json.dump({"products": products}, f, ensure_ascii=False, indent=1)

print(f"{len(products)} products, {sum(len(p['photos']) for p in products)} photos")
if missing:
    print("MISSING:", " ".join(sorted(set(missing))))
