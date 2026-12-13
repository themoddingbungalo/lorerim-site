"""
Trim transparent renders to their contents and save them as one WebP, side by side when there are
several (the light and heavy versions of a set).

  py -3 webp.py <render.png> [<render.png> ...] <out.webp>
"""
import sys

from PIL import Image

*sources, dst = sys.argv[1:]
HEIGHT = 640  # cards show it about 300px tall: enough for 2x screens
MARGIN = 0.03
GAP = 0.04  # between figures, as a share of the height


def trimmed(path):
    im = Image.open(path).convert("RGBA")
    box = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    if box:
        im = im.crop(box)
    return im.resize((max(1, round(im.width * HEIGHT / im.height)), HEIGHT), Image.LANCZOS)


figures = [trimmed(s) for s in sources]
margin = round(HEIGHT * MARGIN)
gap = round(HEIGHT * GAP)
width = sum(f.width for f in figures) + gap * (len(figures) - 1) + 2 * margin
out = Image.new("RGBA", (width, HEIGHT + 2 * margin), (0, 0, 0, 0))
x = margin
for f in figures:
    out.alpha_composite(f, (x, margin))
    x += f.width + gap
out.save(dst, "WEBP", quality=86, method=6)
print(f"  -> {dst} ({out.width}x{out.height})")
