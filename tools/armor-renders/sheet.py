"""
A contact sheet of armor renders, labelled, on the site's panel colour: the way to review a batch.

  py -3 tools/armor-renders/sheet.py [--height N] <out.png> [<render.webp|png> ...]

With no inputs it takes every public/img/guides/armor/*.webp. --height is each figure's height in
pixels (default 300, for an overview); use about 560 to judge seams, hands and gaps, with a handful
of renders per sheet. Rows wrap at 2000px.
"""
import glob
import os
import sys

from PIL import Image, ImageDraw

args = sys.argv[1:]
HEIGHT = 300
if "--height" in args:
    i = args.index("--height")
    HEIGHT = int(args[i + 1])
    del args[i:i + 2]
if not args:
    sys.exit(__doc__)
out, *sources = args
if not sources:
    root = os.path.join(os.path.dirname(__file__), "..", "..", "public", "img", "guides", "armor")
    sources = sorted(glob.glob(os.path.join(root, "*.webp")))

PAD, LABEL, MAX_WIDTH = 8, 22, 2000
PANEL = (27, 27, 30)  # --panel

figures = []
for path in sources:
    im = Image.open(path).convert("RGBA")
    figures.append((os.path.splitext(os.path.basename(path))[0], im.resize((max(1, round(im.width * HEIGHT / im.height)), HEIGHT))))

rows, row, width = [], [], PAD
for label, im in figures:
    if row and width + im.width + PAD > MAX_WIDTH:
        rows.append(row)
        row, width = [], PAD
    row.append((label, im))
    width += im.width + PAD
if row:
    rows.append(row)

sheet_width = max(sum(im.width + PAD for _, im in r) + PAD for r in rows)
sheet = Image.new("RGB", (sheet_width, len(rows) * (HEIGHT + LABEL + PAD) + PAD), PANEL)
draw = ImageDraw.Draw(sheet)
y = PAD
for r in rows:
    x = PAD
    for label, im in r:
        sheet.paste(im, (x, y), im)
        draw.text((x, y + HEIGHT + 4), label, fill=(180, 180, 180))
        x += im.width + PAD
    y += HEIGHT + LABEL + PAD
sheet.save(out)
print(f"{out} ({sheet.width}x{sheet.height}, {len(figures)} renders)")
