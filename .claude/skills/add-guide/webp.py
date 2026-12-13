"""Convert an image to WebP for the site.

    py -3 webp.py SRC OUT [--card] [--width N] [--quality Q]

--card     centre-crop to 16:9 first (hub cards show a 16:9 picture) and default to 900px wide
--gallery  a picture in a gallery (several pictures on one line of markdown): writes OUT at 1400px for
           the full-screen view and OUT-sm.webp at 640px for the thumbnail
--width    longest allowed width in pixels (default 900 for cards, 1200 otherwise); never upscales
--quality  WebP quality, default 80

Needs Pillow (pip install Pillow).
"""
import argparse
import os

from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('src')
ap.add_argument('out')
ap.add_argument('--card', action='store_true')
ap.add_argument('--gallery', action='store_true')
ap.add_argument('--width', type=int)
ap.add_argument('--quality', type=int, default=80)
a = ap.parse_args()

im = Image.open(a.src)
has_alpha = im.mode in ('RGBA', 'LA') or 'transparency' in im.info
im = im.convert('RGBA' if has_alpha else 'RGB')

if a.card:
    w, h = im.size
    if w / h > 16 / 9:
        nw = round(h * 16 / 9)
        im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = round(w * 9 / 16)
        im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))

def save(im, out, max_w, quality):
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    im.save(out, 'WEBP', quality=quality, method=6)
    print(f'{out}  {im.width}x{im.height}  {os.path.getsize(out) // 1024} KB')


if a.gallery:
    save(im, a.out, a.width or 1400, a.quality)
    save(im, a.out[: -len('.webp')] + '-sm.webp', 640, min(a.quality, 72))
else:
    save(im, a.out, a.width or (900 if a.card else 1200), a.quality)
