"""The installed app (service worker) over http, the way GitHub Pages serves it (pages may be cached for 10 minutes)."""
import functools, http.server, os, shutil, threading

class Pages(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600'); super().end_headers()
    def log_message(self, *a): pass

def test_a_new_version_shows_at_once_and_the_game_opens_offline(browser, dist, tmp_path):
    site = tmp_path / 'site'; shutil.copytree(os.path.join(dist, 'web'), site)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Pages, directory=str(site)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_port}/'
    ctx = browser.new_context(); page = ctx.new_page()
    try:
        page.goto(url); page.evaluate('navigator.serviceWorker.ready.then(()=>0)')
        page.reload(); assert page.evaluate('!!navigator.serviceWorker.controller'), 'the app did not install'
        # a new version is published: the very next open shows it (it used to take a second open)
        index = site / 'index.html'
        index.write_text(index.read_text(encoding='utf-8').replace('<head>', '<head><meta name="v" content="new">', 1), encoding='utf-8')
        page.reload()
        assert page.evaluate("!!document.querySelector('meta[name=v]')"), 'the old version was shown'
        assert page.evaluate('LEVELS.length') > 0
        # no network: the game still opens, and it is the new version
        page.wait_for_timeout(500); ctx.set_offline(True); page.reload()
        assert page.evaluate('LEVELS.length') > 0, 'the game does not open offline'
        assert page.evaluate("!!document.querySelector('meta[name=v]')"), 'offline it opened an old copy'
    finally:
        ctx.close(); srv.shutdown()
