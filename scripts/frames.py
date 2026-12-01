"""Extract clean reel frames referenced as "V_<code>_<k>" in scripts/catalog.py (and EXTRA) from research/vid/<code>.mp4.

k = 0..7 → the frame at (k + 0.5) / 8 of the video length, full resolution → research/raw/V_<code>_<k>.jpg
Run: ~/Desktop/nudes/research/.venv/bin/python -I scripts/frames.py
"""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import catalog  # noqa: E402
import imageio_ffmpeg  # noqa: E402

FF = imageio_ffmpeg.get_ffmpeg_exe()
RAW = os.path.join(ROOT, "research", "raw")
VID = os.path.join(ROOT, "research", "vid")

ids = set()
for p in catalog.PRODUCTS:
    for _, _, photos in p["colors"]:
        ids.update(x for x in photos if x.startswith("V_"))
ids.update(x for x in catalog.ED if x.startswith("V_"))
ids.update(getattr(catalog, "EXTRA", []))


def duration(path):
    out = subprocess.run([FF, "-i", path], capture_output=True, text=True).stderr
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", out).groups()
    return int(h) * 3600 + int(m) * 60 + float(s)


done = 0
for pid in sorted(ids):
    code, k = pid[2:].rsplit("_", 1)
    dst = os.path.join(RAW, f"{pid}.jpg")
    if os.path.exists(dst) or os.path.exists(os.path.join(ROOT, "public", "images", "p", f"{pid}.webp")):
        continue
    src = os.path.join(VID, f"{code}.mp4")
    if not os.path.exists(src):
        print("no video", code)
        continue
    t = duration(src) * (int(k) + 0.5) / 8
    subprocess.run([FF, "-v", "error", "-ss", f"{t:.2f}", "-i", src, "-frames:v", "1", "-q:v", "2", "-y", dst], check=True)
    done += 1
print(f"{done} frames extracted, {len(ids)} referenced")
