"""
Head-and-shoulders crops of the follower renders, for the round portraits on the Expanded
Followers page (the banter web and the codex's page strip).

    py -3 scripts/follower-heads.py [--sheet <png>] [id ...]

Reads public/img/guides/followers/<id>.webp (transparent cut-outs, head at the top) and writes
public/img/guides/followers/heads/<id>.webp, 160px square. The head is found from the picture's
alpha: the topmost blob wide enough to be a head (a weapon held up is narrower), then a square
around it. Pets (the Followers guide's pets section) are shown whole. --sheet writes a contact
sheet to check the crops by eye. A crop that misses goes in NUDGE (dx, dy, scale).
"""
import sys
from pathlib import Path

import json

from PIL import Image, ImageDraw

SRC = Path("public/img/guides/followers")
OUT = SRC / "heads"
SIZE = 160
# Per-follower corrections, in source pixels: move the centre, and scale the square.
NUDGE = {"derkeethus": (42, 0, 1)}  # his head fin is taken for the head


def segments(row):
    """Runs of opaque pixels in one row: [(start, end)]."""
    out, start = [], None
    for x, a in enumerate(row):
        if a > 128 and start is None:
            start = x
        elif a <= 128 and start is not None:
            out.append((start, x))
            start = None
    if start is not None:
        out.append((start, len(row)))
    return out


def head_box(im):
    a = im.getchannel("A")
    w, h = a.size
    px = a.load()
    rows = [[px[x, y] for x in range(w)] for y in range(h)]
    top = next(y for y in range(h) if any(v > 128 for v in rows[y]))
    # The middle of the body (the torso's rows), so that a weapon held up beside it isn't taken for the head.
    xs = [x for y in range(top + 150, min(h, top + 260)) for x, v in enumerate(rows[y]) if v > 128]
    body = sum(xs) / len(xs) if xs else w / 2
    # Scan down for the first row with a run 24-80 px wide, near the body's middle, that stays about
    # as wide for 12 rows: the head (or the hood or helmet on it).
    for y in range(top, min(h, top + 200)):
        for s, e in segments(rows[y]):
            if not 24 <= e - s <= 80 or abs((s + e) / 2 - body) > 70:
                continue
            cx = (s + e) / 2
            ok = 0
            for yy in range(y, y + 12):
                if any(ss <= cx <= ee and 20 <= ee - ss <= 95 for ss, ee in segments(rows[yy])):
                    ok += 1
            if ok >= 11:
                return cx, y, False
    return body, top, False


def pets():
    """Ids of the Followers guide's pets: they are shown whole."""
    roster = json.loads(Path("content/guides/followers.json").read_text(encoding="utf8"))
    return {it["id"] for c in roster["categories"] if c["id"] == "pets" for it in c["items"]}


PETS = pets()


def crop(fid):
    im = Image.open(SRC / f"{fid}.webp").convert("RGBA")
    if fid in PETS:
        # The whole animal, in a square around it.
        bb = im.getbbox()
        side = max(bb[2] - bb[0], bb[3] - bb[1]) * 1.04
        cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
        box = (round(cx - side / 2), round(cy - side / 2), round(cx + side / 2), round(cy + side / 2))
        out = Image.new("RGBA", (round(side), round(side)))
        out.paste(im.crop(box), (0, 0))
        return out.resize((SIZE, SIZE), Image.LANCZOS)
    cx, ty, creature = head_box(im)
    side = 150
    dx, dy, sc = NUDGE.get(fid, (0, 0, 1))
    side *= sc
    cx += dx
    cy = ty + side * 0.42 + dy
    box = (round(cx - side / 2), round(cy - side / 2), round(cx + side / 2), round(cy + side / 2))
    out = Image.new("RGBA", (round(side), round(side)))
    out.paste(im.crop(box), (0, 0))
    return out.resize((SIZE, SIZE), Image.LANCZOS)


def main(args):
    sheet = None
    if "--sheet" in args:
        i = args.index("--sheet")
        sheet = args[i + 1]
        args = args[:i] + args[i + 2 :]
    ids = args or sorted(p.stem for p in SRC.glob("*.webp"))
    OUT.mkdir(exist_ok=True)
    done = []
    for fid in ids:
        im = crop(fid)
        im.save(OUT / f"{fid}.webp", "WEBP", quality=88, method=6)
        done.append((fid, im))
    if sheet:
        cols = 12
        rows = (len(done) + cols - 1) // cols
        s = Image.new("RGB", (cols * (SIZE + 8), rows * (SIZE + 24)), (24, 24, 26))
        d = ImageDraw.Draw(s)
        for n, (fid, im) in enumerate(done):
            x, y = (n % cols) * (SIZE + 8), (n // cols) * (SIZE + 24)
            s.paste(im, (x, y), im)
            d.ellipse((x, y, x + SIZE, y + SIZE), outline=(200, 170, 90))
            d.text((x + 4, y + SIZE + 6), fid[:24], fill=(220, 220, 220))
        s.save(sheet)
    print(f"{len(done)} heads in {OUT}")


main(sys.argv[1:])
