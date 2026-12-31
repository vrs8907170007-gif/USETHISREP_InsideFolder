#!/usr/bin/env python3
"""Light cover copies for the Bookstore and Contribution pages (v88). Run after adding or changing a cover, BEFORE build_books.py.
Every cover named in catalog.json gets assets/thumbs/<name>-240.webp and <name>-460.webp. Originals are never changed (book.html uses them).
A changed cover needs a NEW file name, because browsers keep /assets/ for 7 days.   Usage: python3 netlify/make_thumbs.py   (needs Pillow)"""
import json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cat = json.load(open(os.path.join(ROOT, "catalog.json"), encoding="utf-8"))
src = {b.get("cover") for b in cat["books"]} | {f.get("cover") for b in cat["books"] for f in (b.get("formats") or {}).values()}
out = os.path.join(ROOT, "assets", "thumbs"); os.makedirs(out, exist_ok=True); n = 0
for s in sorted(x for x in src if x and x.endswith(".webp")):
    p = os.path.join(ROOT, s); name = os.path.basename(s)[:-5]
    for w, q in ((240, 74), (460, 68)):
        d = os.path.join(out, f"{name}-{w}.webp")
        if os.path.exists(d) and os.path.getmtime(d) >= os.path.getmtime(p): continue
        im = Image.open(p).convert("RGB"); im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(d, quality=q, method=6); n += 1
print(f"make_thumbs: {n} light covers written")
