#!/usr/bin/env python3
"""Cut the dump truck's body out of the finished picture, so the finale can tip it without a jump.

    python tools/images/cut_truck_dump.py                      # writes dump-body/-base/-under.png
    python tools/images/cut_truck_dump.py --check some/dir     # also: composites at rest, -16 and -32 degrees

All three pictures are on the canvas of final_1.png and go into the same rectangle as the final picture.
Layers back to front: under (the frame under the body) -> body -> base (the picture without the body).

- dump-body.png  the body pixels of final_1.png (found by colour: green); the front wall that the cab hides
                 is taken from the "body" part picture (slots-body-art_1.png), warped row by row to meet
                 the front wall and the side panel that are visible in the finished picture.
- dump-base.png  final_1.png with a transparent hole where the body is seen (the cab stays whole).
- dump-under.png the grey frame continued up to the bottom of the body, in the colours of final_1.png;
                 at rest the body covers it all.

Overwrites the three pictures in assets/machines/truck/img/ on every run (with --check too).
dump.tip in art.json (the body's front top corner, for the camera room) is not computed here:
if the body is redrawn, measure it again by hand.

Needs Pillow and numpy.
"""
import argparse, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TRUCK = os.path.join(ROOT, 'assets', 'machines', 'truck')
IMG = os.path.join(TRUCK, 'img')

def hue_sat(rgb):
    r, g, b = (rgb[..., i] for i in range(3))
    mx = rgb.max(-1); mn = rgb.min(-1); c = mx - mn
    sat = np.where(mx > 0, c / np.maximum(mx, 1), 0)
    hue = np.zeros_like(r); cc = np.maximum(c, 1e-6)
    hr = (mx == r) & (c > 0); hg = (mx == g) & (c > 0) & ~hr; hb = (c > 0) & ~hr & ~hg
    hue[hr] = (60 * (g - b) / cc)[hr] % 360
    hue[hg] = (60 * (2 + (b - r) / cc))[hg]
    hue[hb] = (60 * (4 + (r - g) / cc))[hb]
    return hue, sat

def component(mask, seed):
    """the connected part of mask that holds seed, with its holes filled"""
    im = Image.fromarray(mask.astype(np.uint8) * 255).copy()   # copy: an image over a numpy buffer is read-only
    ImageDraw.floodfill(im, seed, 128)
    comp = np.array(im) == 128
    # outside = the not-body region reachable from the picture's border (the body touches the top and left edges)
    out = Image.fromarray((~comp).astype(np.uint8) * 255).copy()
    h, w = mask.shape
    for x, y in [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]:
        if out.getpixel((x, y)) == 255: ImageDraw.floodfill(out, (x, y), 128)
    return np.array(out) != 128

def grow(mask, px):
    return np.array(Image.fromarray(mask.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(2 * px + 1))) > 0

def place_art(art, size, rect):
    """the part picture as the game puts it into its slot (rect in final-picture pixels), as float RGBA"""
    x0, y0, w, h = rect; aw, ah = art.size
    im = art.transform(size, Image.AFFINE, (aw / w, 0, -x0 * aw / w, 0, ah / h, -y0 * ah / h), Image.BICUBIC)
    return np.array(im).astype(float)

def run_ends(row_light, x0):
    """last x of the light run that starts at x0 (None if x0 is not light)"""
    if not row_light[x0]: return None
    x = x0
    while x + 1 < len(row_light) and row_light[x + 1]: x += 1
    return x

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--check', help='folder for check pictures (composites at rest, -16 and -32 degrees)')
    a = ap.parse_args()

    art_json = json.load(open(os.path.join(TRUCK, 'art.json'), encoding='utf-8'))
    fin_im = Image.open(os.path.join(IMG, 'final_1.png')).convert('RGBA')
    W, H = fin_im.size
    fin = np.array(fin_im).astype(float)
    # final_1.png fills x=0..730, y=0..491 of the view: view units -> pixels
    sx, sy = W / 730.0, H / 491.0
    bx, by, bw, bh = art_json['slots']['body']['bbox']
    hinge = (art_json['hinge'][0] * sx, art_json['hinge'][1] * sy)
    alpha = fin[..., 3]
    hue, sat = hue_sat(fin[..., :3])
    yy, xx = np.mgrid[0:H, 0:W]

    # 1. the body as seen: green pixels (light, mid and the dark green outline), one piece, holes filled
    green = (alpha > 0) & (sat > 0.35) & (hue > 64) & (hue < 170)
    seen = component(green, (200, 150))

    # 2. the front wall hidden by the cab: the body part picture, warped row by row so that its side panel
    #    meets the side panel of the finished picture and its front wall the front wall seen above the cab roof
    part = Image.open(os.path.join(IMG, 'slots-body-art_1.png')).convert('RGBA')
    pl = place_art(part, (W, H), (bx * sx, by * sy, bw * sx, bh * sy))
    # first fit it up and down: in the finished picture the front wall starts higher (under a higher visor)
    # and the bottom is a little lower
    mid = lambda p: (p[..., 3] > 128) & (p[..., 1] > 140) & (p[..., 1] < 178) & (p[..., 0] < 125)
    def first_mid(p, x):   # the first row of the front wall's flat colour (4 rows of it, not a speck of shading)
        m = mid(p[40:90, x]); return 40 + next(i for i in range(len(m) - 4) if m[i:i + 4].all())
    top_f = np.median([first_mid(fin, x) for x in range(365, 406, 5)])
    top_a = np.median([first_mid(pl, x - 13) for x in range(365, 406, 5)])    # its front wall is ~13 px left
    bot_f = 200 + np.median([np.nonzero(seen[200:250, x])[0].max() for x in range(250, 301, 5)])
    bot_a = 200 + np.median([np.nonzero(pl[200:250, x, 3] > 128)[0].max() for x in range(250, 301, 5)])
    ky = (bot_a - top_a) / (bot_f - top_f)
    ysrc = top_a + (np.arange(H) - top_f) * ky
    pre = pl.copy(); pre[..., :3] *= pre[..., 3:4] / 255.0
    i0 = np.clip(np.floor(ysrc).astype(int), 0, H - 1); i1 = np.clip(i0 + 1, 0, H - 1); t = (ysrc - np.floor(ysrc))[:, None, None]
    pre = pre[i0] * (1 - t) + pre[i1] * t
    pl = pre.copy(); pl[..., :3] = np.where(pl[..., 3:4] > 0, pl[..., :3] * 255.0 / np.maximum(pl[..., 3:4], 1e-6), 0)
    light =lambda p: (p[..., 3] > 128) & (p[..., 1] > 185) & (p[..., 0] > 120) & (p[..., 0] < 200)
    lf, la = light(fin), light(pl)
    X0 = 300                               # a column of the side panel (between the last window and the cab)
    Y0, Y1 = 56, 240                       # rows where the cab can cover the body
    ys = np.arange(Y0, Y1)
    dy, ca_rows = [], []
    for y in ys:
        f, p = run_ends(lf[y], X0), run_ends(la[y], X0)
        dy.append(np.nan if f is None or p is None else f - p); ca_rows.append(np.nan if p is None else p)
    def fill_smooth(v, win=9):
        v = np.array(v, float); ok = ~np.isnan(v)
        v = np.interp(ys, ys[ok], v[ok])
        pad = np.pad(v, win // 2, mode='edge')
        return np.convolve(pad, np.ones(win) / win, mode='valid')
    sc = fill_smooth(dy)                   # shift of the side panel's edge (the corner with the front wall)
    ca = fill_smooth(ca_rows)              # where that corner is in the part picture
    # shift of the front wall's outer edge: from the rows just above the cab roof, where it is seen
    ea_of = lambda y: np.nonzero(pl[y, :, 3] > 128)[0].max()
    se = float(np.median([np.nonzero(seen[y])[0].max() - ea_of(y) for y in range(60, 65)]))
    # warp each row: left of the corner shift by sc, right of the outer edge by se, linear in between
    pre = pl.copy(); pre[..., :3] *= pre[..., 3:4] / 255.0     # premultiplied, so edges blend with nothing cleanly
    warped = np.zeros_like(pl); X = np.arange(W, dtype=float)
    for i, y in enumerate(ys):
        if not (pl[y, :, 3] > 128).any(): continue   # below the part picture
        c, ea = ca[i], ea_of(y)
        src = np.interp(X, [c + sc[i], ea + se], [c, ea], left=np.nan, right=np.nan)
        src = np.where(X < c + sc[i], X - sc[i], np.where(X > ea + se, X - se, src))
        for ch in range(4):
            warped[y, :, ch] = np.interp(src, X, pre[y, :, ch], left=0, right=0)
    a_ = np.maximum(warped[..., 3:4], 1e-6)
    warped[..., :3] = np.where(warped[..., 3:4] > 0, warped[..., :3] * 255.0 / a_, 0)
    # the body's edge along the cab: those pixels are half cab outline, half green; they stay on the cab,
    # and the body there is taken from the part picture too
    cab = (alpha > 128) & ~seen & (yy >= Y0) & (yy < Y1) & (xx >= 290)
    seen &= ~(grow(cab, 1) & (xx >= 290) & (yy >= Y0) & (yy < 236) & (alpha > 250))
    # only where the cab covers the body (the rest of the part picture is not used)
    hidden = (warped[..., 3] > 8) & ~seen & (alpha > 128) & (yy >= 60) & (xx >= 290) & (yy <= 236)
    # 3. the frame under the body: the grey frame of final_1.png continued up to the bottom of the body,
    #    with a dark outline on top and on the left, the darker band under the body, then grey (4x supersampled)
    OUT, SHADE, GREY = np.array((37, 39, 41.)), np.array((86, 90, 97.)), np.array((131, 136, 148.))
    cols = range(115, 281)
    fit = np.polyfit(list(cols), [np.nonzero(seen[:245, x])[0].max() for x in cols], 1)   # the body's bottom line
    left = int(np.nonzero(alpha[280] > 128)[0].min())   # the frame's left edge (below the hinge lug)
    SS, R, LINE = 4, 6.0, 5.0
    Y, Xs = (np.mgrid[0:H * SS, 0:W * SS] + 0.5) / SS
    top = np.polyval(fit, Xs) - 4.5                      # the frame's top edge: where the body's bottom outline is
    inside = (Xs >= left) & (Xs <= 346) & (Y >= top) & (Y <= 300)
    cx, cy = left + R, np.polyval(fit, left) - 4.5 + R
    in_corner = (Xs < cx) & (Y < cy); rr = np.hypot(Xs - cx, Y - cy)
    inside &= ~(in_corner & (rr > R))
    edge = (Xs - left < LINE) | (Y - top < LINE) | (in_corner & (rr > R - LINE))
    col = np.where(edge[..., None], OUT, np.where((Y - top < LINE + 6)[..., None], SHADE, GREY)) * inside[..., None]
    pre = np.concatenate([col, inside[..., None] * 255.0], -1)
    under = pre.reshape(H, SS, W, SS, 4).mean((1, 3))
    under[..., :3] = np.where(under[..., 3:4] > 0, under[..., :3] * 255 / np.maximum(under[..., 3:4], 1e-6), 0)
    under[alpha < 240] = 0                               # only where something covers it at rest

    # the body's soft edge over the frame (green blended into grey) goes with the body: the frame is in 'under'
    tint = fin[..., 1] - (fin[..., 0] + fin[..., 2]) / 2   # grey of the frame is about -3, its blend with green > 4
    soft = grow(seen, 1) & ~seen & (under[..., 3] > 250) & (sat < 0.35) & (tint > 4) & (alpha > 250)
    seen |= soft

    body = np.zeros_like(fin)
    body[seen] = fin[seen]
    body[hidden] = warped[hidden]

    # 4. the picture without the body
    base = fin.copy(); base[seen] = 0

    to8 = lambda arr: Image.fromarray(np.clip(np.rint(arr), 0, 255).astype(np.uint8), 'RGBA')
    outs = {'dump-body.png': to8(body), 'dump-base.png': to8(base), 'dump-under.png': to8(under)}
    for name, im in outs.items():
        im.save(os.path.join(IMG, name), optimize=True)
    print(f'hinge in pixels: {hinge[0]:.1f}, {hinge[1]:.1f}; front wall shifted by {se:.0f} px at the top')

    rest = Image.new('RGBA', (W, H))
    for name in ('dump-under.png', 'dump-body.png', 'dump-base.png'): rest.alpha_composite(outs[name])
    r = np.array(rest).astype(float)
    # compare premultiplied colour (what is seen over any background) and alpha on their own:
    # final_1.png is 253/255 opaque inside, so where two layers overlap the alpha comes out 255
    pc = np.abs(r[..., :3] * r[..., 3:] - fin[..., :3] * fin[..., 3:]) / 255
    da = np.abs(r[..., 3] - fin[..., 3])
    print(f'rest vs final_1.png: colour mean |diff| {pc.mean():.4f}, max {pc.max():.1f}, pixels off by >8: '
          f'{(pc.max(-1) > 8).sum()}; alpha mean |diff| {da.mean():.3f}, max {da.max():.0f} (0..255)')
    if a.check:
        os.makedirs(a.check, exist_ok=True)
        P = 160   # room around the picture: the tipped body goes above and behind it
        def pad(im):
            t = Image.new('RGBA', (W + 2 * P, H + 2 * P)); t.paste(im, (P, P)); return t
        for ang in (0, -16, -32):
            # SVG rotate(ang) turns clockwise for positive angles (y down); PIL turns counter-clockwise
            b = pad(outs['dump-body.png']).rotate(-ang, resample=Image.BICUBIC, center=(hinge[0] + P, hinge[1] + P))
            c = Image.new('RGBA', b.size, (120, 190, 235, 255))
            for im in (pad(outs['dump-under.png']), b, pad(outs['dump-base.png'])): c.alpha_composite(im)
            c.save(os.path.join(a.check, f'dump-{abs(ang):02d}.png'))
        for name, im in outs.items():
            c = Image.new('RGBA', (W, H), (255, 0, 255, 255)); c.alpha_composite(im)
            c.save(os.path.join(a.check, 'layer-' + name))

if __name__ == '__main__':
    main()
