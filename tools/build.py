#!/usr/bin/env python3
"""Build the game from src/ and assets/ into dist/.

    python3 tools/build.py              build dist/
    python3 tools/build.py --serve      build, then serve dist/web/ on the home network (open it on the tablet)

The site is published by GitHub Actions when a version tag is pushed (.github/workflows/ci.yml, docs/workflow.md).

Outputs
    dist/web/                       the website / installable app (index.html + sw.js + manifest + icons)
    dist/sobery-mashinu.html        one offline file: opens from disk, no internet needed
    dist/sobery-mashinu-pwa.zip     dist/web/ zipped (to host the app anywhere)

Everything (pictures, voice, sounds, music, fonts) is embedded into one HTML file, so the game works offline.
Pictures stay PNG in assets/; the build embeds them as WebP (about 3 times smaller), cached in .cache/webp/.
That needs Pillow (pip install pillow); without it the PNGs are embedded as they are, with a warning.
Everything else uses only the Python standard library.
"""
import base64, hashlib, io, json, os, re, shutil, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, ASSETS, DIST = (os.path.join(ROOT, d) for d in ('src', 'assets', 'dist'))
CACHE = os.path.join(ROOT, '.cache', 'webp')
MIME = {'png': 'image/png', 'jpg': 'image/jpeg', 'webp': 'image/webp', 'svg': 'image/svg+xml', 'woff2': 'font/woff2', 'mp3': 'audio/mpeg'}
PUBLISHED = ['index.html', 'sw.js', 'manifest.webmanifest', 'icon180.png', 'icon512.png', 'robots.txt']
WEBP = {'quality': 90, 'alpha_quality': 100, 'method': 6}   # alpha kept exact: the part outlines stay crisp
STATS = {'png': 0, 'out': 0, 'pillow': None}

def read(*p, mode='r'):
    with open(os.path.join(*p), mode, **({} if 'b' in mode else {'encoding': 'utf-8'})) as f: return f.read()

def write(path, text):
    with open(path, 'w', encoding='utf-8', newline='') as f: f.write(text)   # the same bytes on every system: utf-8, unix line ends

def jload(*p): return json.loads(read(*p))

def b64(path): return base64.b64encode(read(path, mode='rb')).decode()

def to_webp(png):
    """WebP bytes of a PNG file (from the cache when it was converted before), or None without Pillow"""
    if STATS['pillow'] is None:
        try:
            from PIL import Image, features; STATS['pillow'] = features.check('webp')
        except ImportError: STATS['pillow'] = False
        if not STATS['pillow']: print('warning: Pillow with WebP is missing (pip install pillow) — pictures embedded as PNG, the game gets ~3x heavier')
    if not STATS['pillow']: return None
    key = hashlib.sha1(png + json.dumps(WEBP, sort_keys=True).encode()).hexdigest()
    cached = os.path.join(CACHE, key + '.webp')
    if os.path.exists(cached): return read(cached, mode='rb')
    from PIL import Image
    im = Image.open(io.BytesIO(png))
    im = im.convert('RGBA' if im.mode in ('P', 'LA', 'RGBA') or 'transparency' in im.info else 'RGB')
    out = io.BytesIO(); im.save(out, 'WEBP', **WEBP); out = out.getvalue()
    os.makedirs(CACHE, exist_ok=True)
    with open(cached, 'wb') as f: f.write(out)
    return out

def data_uri(path):
    ext = path.rsplit('.', 1)[1]; raw = read(path, mode='rb')
    if ext == 'png':
        webp = to_webp(raw); STATS['png'] += len(raw)
        if webp and len(webp) < len(raw): ext, raw = 'webp', webp
        STATS['out'] += len(raw)
    return f'data:{MIME[ext]};base64,{base64.b64encode(raw).decode()}'

def inline_files(text, base):
    """'@file:<path>' tokens (in json, css) become data: URIs; <path> is relative to `base` (or to the repo root if it starts with assets/)."""
    def rep(m):
        rel = m.group(1)
        return data_uri(os.path.join(ROOT if rel.startswith('assets/') else base, rel))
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
    machines = [{'art': load_json(mdir, m, 'art.json'), 'bg': read(mdir, m, 'bg.svg'), 'level': jload(mdir, m, 'level.json')}
                for m in jload(mdir, 'machines.json')]
    music = jload(ASSETS, 'audio', 'music', 'music.json')
    return {
        'MACHINES': machines,
        'WRONG': load_json(ASSETS, 'common', 'wrong', 'wrong.json'),
        'PUFFS': load_json(ASSETS, 'common', 'fx', 'puffs.json'),
        'DROPS': load_json(ASSETS, 'common', 'fx', 'drops.json'),
        'CLIPS': mp3s('voice'),
        'KIDCLIPS': mp3s('voice-kid'),
        'FX': mp3s('sfx'),
        'MUSICS': [{'d': b64(os.path.join(ASSETS, 'audio', 'music', m['file'])), 'loop': m['loop']} for m in music],
    }

def page(pwa):
    data = game_data()
    js = ''.join(read(SRC, 'js', f) for f in jload(SRC, 'js', 'order.json')['scripts'])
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
    STATS.update(png=0, out=0); site = page(pwa=True)
    if STATS['png']: print(f'pictures: PNG {STATS["png"] / 2**20:.1f} MB -> embedded {STATS["out"] / 2**20:.1f} MB')
    version = hashlib.sha1(site.encode()).hexdigest()[:10]
    write(os.path.join(web, 'index.html'), site)
    write(os.path.join(web, 'sw.js'), read(SRC, 'pwa', 'sw.js').replace('__VERSION__', version))
    for f in PUBLISHED[2:]: shutil.copy(os.path.join(ASSETS, 'pwa', f), web)
    write(os.path.join(DIST, 'sobery-mashinu.html'), page(pwa=False))
    with zipfile.ZipFile(os.path.join(DIST, 'sobery-mashinu-pwa.zip'), 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in PUBLISHED: z.write(os.path.join(web, f), f)
    mb = os.path.getsize(os.path.join(web, 'index.html')) / 2**20
    print(f'dist/ built: version {version}, index.html {mb:.1f} MB')
    if mb > 15.5: print('warning: close to the 16 MB artifact limit')
    return version

def serve(port=8000):
    """dist/web/ over http for the phone or tablet on the same Wi-Fi"""
    import functools, http.server, socket
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.connect(('10.255.255.255', 1)); ip = s.getsockname()[0]   # no packet is sent: only picks the LAN address
    except OSError: ip = 'localhost'
    finally: s.close()
    print(f'open on the tablet: http://{ip}:{port}/   (Ctrl+C to stop)')
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.path.join(DIST, 'web'))
    http.server.ThreadingHTTPServer(('', port), handler).serve_forever()

if __name__ == '__main__':
    build()
    if '--publish' in sys.argv: sys.exit('--publish is gone: the site is published by pushing a version tag (docs/workflow.md)')
    if '--serve' in sys.argv: serve()
