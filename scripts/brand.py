"""Favicon, apple icon and the link preview (OG) image with the FURS_UA wordmark as on the brand's bags
(classic roman between double rules). ~/Desktop/nudes/research/.venv/bin/python -I scripts/brand.py"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "src/app")
ROMAN = "/System/Library/Fonts/Supplemental/Baskerville.ttc"
SANS = "/System/Library/Fonts/Avenir Next.ttc"
INK = (17, 17, 17)
MILK = (246, 243, 239)


def rules(d, x0, x1, y, color, gap, w):
    for k in (0, gap):
        d.rectangle((x0, y + k, x1, y + k + w - 1), fill=color)


def icon(size, path):
    big = size * 4
    im = Image.new("RGB", (big, big), INK)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(ROMAN, int(big * 0.5))
    l, t, r, b = d.textbbox((0, 0), "F", font=f)
    d.text(((big - (r - l)) / 2 - l, (big - (b - t)) / 2 - t), "F", font=f, fill=MILK)
    m = int(big * 0.18)
    rules(d, m, big - m, int(big * 0.16), MILK, int(big * 0.03), max(4, big // 90))
    rules(d, m, big - m, int(big * 0.79), MILK, int(big * 0.03), max(4, big // 90))
    im.resize((size, size), Image.LANCZOS).save(path)


icon(512, os.path.join(APP, "icon.png"))
icon(180, os.path.join(APP, "apple-icon.png"))

# OG 1200×630: editorial photo on the left, the wordmark on the right
og = Image.new("RGB", (1200, 630), "white")
photo = Image.open(os.path.join(ROOT, "public/images/ed/Db780csDQ_m_0.webp")).convert("RGB")
pw = 470
ph = int(photo.height * pw / photo.width)
photo = photo.resize((pw, ph), Image.LANCZOS)
top = int((ph - 630) * 0.3)
og.paste(photo.crop((0, top, pw, top + 630)), (0, 0))
d = ImageDraw.Draw(og)
f = ImageFont.truetype(ROMAN, 92)
t = "FURS_UA"
l, tp, r, b = d.textbbox((0, 0), t, font=f)
cx = pw + (1200 - pw) / 2
x = cx - (r - l) / 2 - l
y = 225
d.text((x, y), t, font=f, fill=INK)
rules(d, cx - 290, cx + 290, y - 22, INK, 8, 2)
rules(d, cx - 290, cx + 290, y + (b - tp) + 32, INK, 8, 2)
fs = ImageFont.truetype(SANS, 20, index=7)
for i, s in enumerate(["LUXURY FUR ATELIER · EST. 2007", "Харків · Київ · доставка по всьому світу"]):
    l, tp, r, b = d.textbbox((0, 0), s, font=fs)
    d.text((cx - (r - l) / 2, 420 + i * 36), s, font=fs, fill=(90, 90, 90))
og.save(os.path.join(APP, "opengraph-image.jpg"), quality=86)
print("ok")
