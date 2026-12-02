#!/usr/bin/env python3
"""Make a generated picture ready for the game: transparent background, trimmed, sized, saved as PNG.

    python tools/images/prep.py art-inbox/fire/whole-20261202-1-1.png assets/machines/fire/img/final_1.png --max 820
    python tools/images/prep.py in.png out.png --key-bg      # the model drew on plain white: make it transparent
    python tools/images/prep.py in.png out.png --flip        # faces left: turn to face right

The output name is the picture's role (slots-ladder-png.png), never the name of the generated file.
"""
import argparse, os, sys
from collections import deque
from PIL import Image

def key_background(im, tol=28):
    """flood-fill from the edges: the plain background colour becomes transparent (inside colours are kept)"""
    im = im.convert('RGBA'); w, h = im.size; px = im.load()
    bg = px[0, 0][:3]
    near = lambda p: p[3] > 0 and sum(abs(p[i] - bg[i]) for i in range(3)) <= tol * 3
    seen = bytearray(w * h); q = deque()
    for x in range(w): q.extend(((x, 0), (x, h - 1)))
    for y in range(h): q.extend(((0, y), (w - 1, y)))
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h) or seen[y * w + x]: continue
        seen[y * w + x] = 1
        if not near(px[x, y]): continue
        px[x, y] = (0, 0, 0, 0)
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    return im

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src'); ap.add_argument('dst')
    ap.add_argument('--max', type=int, default=800, help='longest side in pixels (the game shows parts at 600-800)')
    ap.add_argument('--pad', type=int, default=2, help='transparent margin kept around the picture')
    ap.add_argument('--key-bg', action='store_true', help='remove a plain background colour')
    ap.add_argument('--flip', action='store_true', help='mirror left-right')
    a = ap.parse_args()
    im = Image.open(a.src).convert('RGBA')
    if a.key_bg: im = key_background(im)
    box = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    if not box: sys.exit('the picture is empty (all transparent)')
    im = im.crop((max(0, box[0] - a.pad), max(0, box[1] - a.pad), min(im.width, box[2] + a.pad), min(im.height, box[3] + a.pad)))
    if a.flip: im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    k = a.max / max(im.size)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
    os.makedirs(os.path.dirname(os.path.abspath(a.dst)), exist_ok=True)
    im.save(a.dst, optimize=True)
    print(f'{a.dst}: {im.width}x{im.height}')

if __name__ == '__main__':
    main()
