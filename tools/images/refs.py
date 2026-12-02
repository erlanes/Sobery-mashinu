#!/usr/bin/env python3
"""Collect the finished vehicles of the game into art-inbox/refs/ to upload them into the ChatGPT project.

    python tools/images/refs.py          # art-inbox/refs/ref-tractor.png, ref-truck.png, ...
    python tools/images/refs.py --open   # and open the folder

The ChatGPT project follows them as style samples (tools/images/chatgpt-project.md).
"""
import json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'art-inbox', 'refs')

def main():
    mdir = os.path.join(ROOT, 'assets', 'machines')
    machines = json.load(open(os.path.join(mdir, 'machines.json'), encoding='utf-8'))
    os.makedirs(OUT, exist_ok=True)
    for m in machines:
        src = os.path.join(mdir, m, 'img', 'final_1.png')
        if os.path.exists(src): shutil.copy(src, os.path.join(OUT, f'ref-{m}.png'))
        else: print(f'{m}: no img/final_1.png')
    print(f'{len(os.listdir(OUT))} pictures in {OUT} — upload them into the ChatGPT project (Files)')
    if '--open' in sys.argv and hasattr(os, 'startfile'): os.startfile(OUT)

if __name__ == '__main__':
    main()
