#!/usr/bin/env python3
"""Build the game from src/ and assets/ into dist/.

    python3 tools/build.py              build dist/
    python3 tools/build.py --publish    build, then copy dist/web/ to the repository root (served by GitHub Pages)

Outputs
    dist/web/                       the website / installable app (index.html + sw.js + manifest + icons)
    dist/sobery-mashinu.html        one offline file: opens from disk, no internet needed
    dist/sobery-mashinu-pwa.zip     dist/web/ zipped (to host the app anywhere)

Everything (pictures, voice, sounds, music, fonts) is embedded into one HTML file, so the game works offline.
Only the Python standard library is used.
"""
import base64, hashlib, json, os, re, shutil, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, ASSETS, DIST = (os.path.join(ROOT, d) for d in ('src', 'assets', 'dist'))
MIME = {'png': 'image/png', 'jpg': 'image/jpeg', 'webp': 'image/webp', 'svg': 'image/svg+xml', 'woff2': 'font/woff2', 'mp3': 'audio/mpeg'}
PUBLISHED = ['index.html', 'sw.js', 'manifest.webmanifest', 'icon180.png', 'icon512.png', 'robots.txt']

def read(*p, mode='r'):
    with open(os.path.join(*p), mode) as f: return f.read()

def b64(path): return base64.b64encode(read(path, mode='rb')).decode()

def inline_files(text, base):
    """'@file:<path>' tokens (in json, css) become data: URIs; <path> is relative to `base` (or to the repo root if it starts with assets/)."""
    def rep(m):
        rel = m.group(1); path = os.path.join(ROOT if rel.startswith('assets/') else base, rel)
        return f'data:{MIME[rel.rsplit(".", 1)[1]]};base64,{b64(path)}'
    return re.sub(r'@file:([\w./-]+\.(?:png|jpg|webp|svg|woff2))', rep, text)

def load_json(*p):
    path = os.path.join(*p)
    return json.loads(inline_files(read(path), os.path.dirname(path)))

def mp3s(folder):
    d = os.path.join(ASSETS, 'audio', folder)
    return {f[:-4]: b64(os.path.join(d, f)) for f in sorted(os.listdir(d)) if f.endswith('.mp3')}

def game_data():
    """the values of the __NAME__ placeholders in the scripts"""
    mdir = os.path.join(ASSETS, 'machines')
    machines = [{'art': load_json(mdir, m, 'art.json'), 'bg': read(mdir, m, 'bg.svg'), 'level': json.load(open(os.path.join(mdir, m, 'level.json')))}
                for m in json.load(open(os.path.join(mdir, 'machines.json')))]
    music = json.load(open(os.path.join(ASSETS, 'audio', 'music', 'music.json')))
    return {
        'MACHINES': machines,
        'WRONG': load_json(ASSETS, 'common', 'wrong', 'wrong.json'),
        'PUFFS': load_json(ASSETS, 'common', 'fx', 'puffs.json'),
        'DROPS': load_json(ASSETS, 'common', 'fx', 'drops.json'),
        'CLIPS': mp3s('voice'),
        'FX': mp3s('sfx'),
        'MUSICS': [{'d': b64(os.path.join(ASSETS, 'audio', 'music', m['file'])), 'loop': m['loop']} for m in music],
    }

def page(pwa):
    data = game_data()
    js = ''.join(read(SRC, 'js', f) for f in json.load(open(os.path.join(SRC, 'js', 'order.json')))['scripts'])
    def put(m):
        name = m.group(1)
        if name not in data: sys.exit(f'build: unknown placeholder __{name}__')
        return json.dumps(data[name], ensure_ascii=False, separators=(',', ':'))
    js = re.sub(r'__([A-Z][A-Z0-9]*)__', put, js)
    css = inline_files(read(SRC, 'styles', 'fonts.css'), os.path.join(SRC, 'styles')).rstrip('\n')
    styles = f'<style>{css}</style>\n<style>\n{read(SRC, "styles", "game.css")}</style>'
    head = read(SRC, 'pwa', 'head.html') if pwa else ''
    html = read(SRC, 'index.html').replace('<!-- @head -->\n', head).replace('<!-- @styles -->', styles)
    html = html.replace('<!-- @scripts -->', f'<script>\n{js}</script>' + (read(SRC, 'pwa', 'register.html').rstrip('\n') if pwa else ''))
    assert '@file:' not in html and not re.search(r'__[A-Z][A-Z0-9]*__', html.replace('__VERSION__', ''))
    return html

def build():
    shutil.rmtree(DIST, ignore_errors=True); web = os.path.join(DIST, 'web'); os.makedirs(web)
    site = page(pwa=True)
    version = hashlib.sha1(site.encode()).hexdigest()[:10]
    open(os.path.join(web, 'index.html'), 'w').write(site)
    open(os.path.join(web, 'sw.js'), 'w').write(read(SRC, 'pwa', 'sw.js').replace('__VERSION__', version))
    for f in PUBLISHED[2:]: shutil.copy(os.path.join(ASSETS, 'pwa', f), web)
    open(os.path.join(DIST, 'sobery-mashinu.html'), 'w').write(page(pwa=False))
    with zipfile.ZipFile(os.path.join(DIST, 'sobery-mashinu-pwa.zip'), 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in PUBLISHED: z.write(os.path.join(web, f), f)
    mb = os.path.getsize(os.path.join(web, 'index.html')) / 2**20
    print(f'dist/ built: version {version}, index.html {mb:.1f} MB')
    if mb > 15.5: print('warning: close to the 16 MB artifact limit')
    return version

def publish():
    for f in PUBLISHED: shutil.copy(os.path.join(DIST, 'web', f), os.path.join(ROOT, f))
    print('copied dist/web/ to the repository root — commit and push to update the site')

if __name__ == '__main__':
    build()
    if '--publish' in sys.argv: publish()
