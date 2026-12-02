"""Shared test setup: build the game once, open it in headless Chromium.

Run:  python3 -m pytest -q            (all)
      python3 -m pytest -q -k finale  (only the finale shows)
Needs: pip install pytest playwright && python3 -m playwright install chromium
Set CHROME=/path/to/chrome to use an installed browser instead.
"""
import os, sys, pytest
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import build as builder  # noqa: E402

@pytest.fixture(scope='session')
def dist():
    builder.build()
    return os.path.join(ROOT, 'dist')

@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as p:
        opts = {'args': ['--no-sandbox', '--autoplay-policy=no-user-gesture-required']}
        if os.environ.get('CHROME'): opts['executable_path'] = os.environ['CHROME']
        b = p.chromium.launch(**opts)
        yield b
        b.close()

class Game:
    """a page with the game, the intro skipped, collecting JS errors"""
    def __init__(self, browser, url, size=(1180, 820)):
        self.ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=True)
        self.page = self.ctx.new_page(); self.errors = []
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.page.goto(url); self.page.wait_for_timeout(500); self.js('endIntro()')
    def js(self, expr, arg=None): return self.page.evaluate(expr, arg) if arg is not None else self.page.evaluate(expr)
    def wait(self, ms): self.page.wait_for_timeout(ms)
    def open_level(self, i):
        self.js(f"document.querySelectorAll('.lvl')[{i}].click()"); self.wait(900)
    def finish_level(self):
        """put every part in place at once and show the win"""
        self.js("Object.keys(SLOTS).forEach(k=>{filled[k]=true; partEls[k].classList.add('on'); ghostEls[k].classList.add('off');}); showFinal(); win();")
    def close(self): self.ctx.close()

@pytest.fixture
def game(browser, dist):
    games = []
    def make(size=(1180, 820), file='web/index.html'):
        g = Game(browser, 'file://' + os.path.join(dist, file), size); games.append(g); return g
    yield make
    for g in games:
        assert not g.errors, g.errors
        g.close()
