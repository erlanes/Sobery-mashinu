#!/usr/bin/env python3
"""Screenshots of a finale show, frame by frame — to check an animation by eye.

    python3 tools/frames.py <machine> [--size 1180x820] [--frames 30] [--every 250]

Builds the game, opens the machine's level, builds it instantly, starts its finale and saves
dist/frames/<machine>_<size>_NN.png plus one contact sheet dist/frames/<machine>_<size>.png.
Check at least a tablet (1180x820) and a phone (390x844). Needs playwright (+ Pillow for the sheet).
"""
import argparse, json, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools'))
import build as builder  # noqa: E402

def main():
    a = argparse.ArgumentParser(); a.add_argument('machine'); a.add_argument('--size', default='1180x820')
    a.add_argument('--frames', type=int, default=30); a.add_argument('--every', type=int, default=250); o = a.parse_args()
    machines = json.load(open(os.path.join(ROOT, 'assets', 'machines', 'machines.json'), encoding='utf-8'))
    i = machines.index(o.machine); w, h = map(int, o.size.split('x'))
    builder.build(); out = os.path.join(ROOT, 'dist', 'frames'); os.makedirs(out, exist_ok=True)
    with sync_playwright() as p:
        opts = {'args': ['--no-sandbox']}
        if os.environ.get('CHROME'): opts['executable_path'] = os.environ['CHROME']
        b = p.chromium.launch(**opts); pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + os.path.join(ROOT, 'dist', 'web', 'index.html')); pg.wait_for_timeout(400); pg.evaluate('endIntro()')
        pg.evaluate(f"document.querySelectorAll('.lvl')[{i}].click()"); pg.wait_for_timeout(900)
        pg.evaluate("Object.keys(SLOTS).forEach(k=>{filled[k]=true; partEls[k].classList.add('on'); ghostEls[k].classList.add('off');}); showFinal(); win();")
        pg.wait_for_timeout(4800); pg.evaluate('act()')
        shots = []
        for n in range(o.frames):
            pg.wait_for_timeout(o.every); f = os.path.join(out, f'{o.machine}_{o.size}_{n:02d}.png'); pg.screenshot(path=f); shots.append(f)
        b.close()
    try:
        from PIL import Image
        tw = 300; th = round(tw*h/w); cols = 6; rows = (len(shots) + cols - 1)//cols
        sheet = Image.new('RGB', (tw*cols, th*rows), 'white')
        for k, f in enumerate(shots): sheet.paste(Image.open(f).resize((tw, th)), ((k % cols)*tw, (k//cols)*th))
        sheet.save(os.path.join(out, f'{o.machine}_{o.size}.png')); print('sheet:', os.path.join(out, f'{o.machine}_{o.size}.png'))
    except ImportError: pass
    print('errors:', errs or 'none')

if __name__ == '__main__': main()
