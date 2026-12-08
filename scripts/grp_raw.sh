#!/bin/zsh
# research/grp/o_<msg id>.<jpg|heic|cr2> (originals from the Telegram group) → research/raw/g<msg id>.jpg (long side 2600, EXIF orientation applied)
cd "$(dirname "$0")/.." || exit 1
for f in research/grp/o_*; do
  id=${${f:t:r}#o_}
  out=research/raw/g$id.jpg
  [[ -f $out ]] && continue
  sips -s format jpeg -s formatOptions 92 -Z 2600 "$f" --out "$out" >/dev/null 2>&1 || echo "FAIL $f"
done
ls research/raw/g*.jpg | wc -l
