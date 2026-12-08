"""Telegram channel @furss_ua → research/raw for scripts/build.py.

Photo ids used in scripts/catalog.py:
  "tg<post>_<i>"        — photo i of the post's album. The public t.me/s/ preview serves only 533×800 copies, so the
                          originals (1920×2560 / 1706×2560) were downloaded through Telegram Web (logged in, see CLAUDE.md)
                          straight into research/raw/tg<post>_<i>.jpg — this script only falls back to the 533×800 copy.
  "tgv<post>_<v>_<k>"   — frame k (0..7, at (k + 0.5) / 8 of the length) of video v of the post (research/tg/vid/<post>_<v>.mp4, 720×1280)
Run: ~/Desktop/nudes/research/.venv/bin/python -I scripts/tg_frames.py
"""
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import catalog  # noqa: E402
import imageio_ffmpeg  # noqa: E402

FF = imageio_ffmpeg.get_ffmpeg_exe()
RAW = os.path.join(ROOT, "research", "raw")
TG = os.path.join(ROOT, "research", "tg")
OUT = os.path.join(ROOT, "public", "images", "p")
os.makedirs(RAW, exist_ok=True)

ids = {x for p in catalog.PRODUCTS for _, _, photos in p["colors"] for x in photos if x.startswith("tg")}
ids |= {x for x in catalog.ED if x.startswith("tg")}


def duration(path):
    out = subprocess.run([FF, "-i", path], capture_output=True, text=True).stderr
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", out).groups()
    return int(h) * 3600 + int(m) * 60 + float(s)


n = 0
for pid in sorted(ids):
    dst = os.path.join(RAW, f"{pid}.jpg")
    if os.path.exists(dst) or os.path.exists(os.path.join(OUT, f"{pid}.webp")):
        continue
    if pid.startswith("tgv"):
        post, v, k = pid[3:].split("_")
        src = os.path.join(TG, "vid", f"{post}_{v}.mp4")
        if not os.path.exists(src):
            print("no video", pid)
            continue
        t = duration(src) * (int(k) + 0.5) / 8
        subprocess.run([FF, "-v", "error", "-ss", f"{t:.2f}", "-i", src, "-frames:v", "1", "-q:v", "2", "-y", dst], check=True)
    else:
        post, i = pid[2:].split("_")
        src = os.path.join(TG, "raw", f"P{post}_{i}.jpg")
        if not os.path.exists(src):
            print("no photo", pid)
            continue
        shutil.copy(src, dst)
    n += 1
print(f"{n} files prepared, {len(ids)} referenced")
