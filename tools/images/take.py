#!/usr/bin/env python3
"""Take the picture just downloaded from ChatGPT into art-inbox/<machine>/, named by its role.

    python tools/images/take.py fire ladder                 # the newest picture in Downloads (last 30 minutes)
    python tools/images/take.py fire ladder --from C:/path/picture.png
    python tools/images/take.py fire ladder --minutes 120

The file in Downloads is left as it is. Next to the copy goes a .json (source, request from ask.py, date) for CREDITS.md.
Then: tools/images/prep.py puts it into the game.
"""
import argparse, datetime, glob, json, os, sys, time
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
INBOX = os.path.join(ROOT, 'art-inbox')
DOWNLOADS = os.environ.get('DOWNLOADS') or os.path.join(os.path.expanduser('~'), 'Downloads')

def newest(folder, minutes):
    files = [f for ext in ('png', 'webp', 'jpg', 'jpeg') for f in glob.glob(os.path.join(folder, '*.' + ext))]
    files = [f for f in files if time.time() - os.path.getmtime(f) < minutes * 60]
    return max(files, key=os.path.getmtime) if files else None

def corners_transparent(im):
    if im.mode != 'RGBA': return False
    w, h = im.size
    return all(im.getpixel(p)[3] < 16 for p in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)))

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('machine'); ap.add_argument('role')
    ap.add_argument('--from', dest='src', help='the picture (default: the newest one in Downloads)')
    ap.add_argument('--minutes', type=int, default=30, help='how fresh the picture in Downloads must be')
    a = ap.parse_args()
    src = a.src or newest(DOWNLOADS, a.minutes)
    if not src: sys.exit(f'no picture in {DOWNLOADS} from the last {a.minutes} minutes (download it from ChatGPT, or --from <file>)')
    im = Image.open(src); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
    out = os.path.join(INBOX, a.machine); os.makedirs(out, exist_ok=True)
    dst = os.path.join(out, f'{a.role}-{datetime.datetime.now():%Y%m%d-%H%M%S}.png')
    im.save(dst)
    last = {}
    try: last = json.load(open(os.path.join(INBOX, '.last-ask.json'), encoding='utf-8'))
    except (OSError, ValueError): pass
    meta = {'source': 'ChatGPT Plus (project «Собери машину — художник»)', 'request': last.get('request'), 'date': datetime.date.today().isoformat()}
    with open(dst[:-4] + '.json', 'w', encoding='utf-8') as f: json.dump(meta, f, ensure_ascii=False, indent=1)
    print(f'{os.path.relpath(dst, ROOT)}  {im.width}x{im.height}')
    if not corners_transparent(im): print('note: the background is not transparent: use tools/images/prep.py --key-bg')

if __name__ == '__main__':
    main()
