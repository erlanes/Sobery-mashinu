"""The game in a browser: loads, every level builds, every part has its voice, every finale plays to the end."""
import json, os, pytest
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MACHINES = json.load(open(os.path.join(ROOT, 'assets', 'machines', 'machines.json'), encoding='utf-8'))

def test_offline_file_and_site_load(game):
    for f in ('web/index.html', 'sobery-mashinu.html'):
        g = game(file=f)
        assert g.js('LEVELS.length') == len(MACHINES)
        assert g.js("document.querySelectorAll('.lvl').length") == len(MACHINES)

def test_pictures_are_webp_and_the_page_fits(dist):
    html = open(os.path.join(dist, 'web', 'index.html'), encoding='utf-8').read()
    # a few tiny pictures stay PNG when WebP would be bigger
    assert html.count('data:image/webp') > 3 * html.count('data:image/png'), 'pictures were not converted (is Pillow installed?)'
    assert len(html.encode()) < 15 * 2**20, 'index.html must stay under 15 MB'

def test_every_part_has_a_recorded_name(game):
    g = game()
    missing = g.js("""LEVELS.flatMap(L => [...L.parts.filter(p => VOICE[p.id] && !CLIPS[VOICE[p.id]]).map(p => p.id),
                                        ...Object.values(L.phrases).flat().filter(c => !CLIPS[c]).map(c => 'phrase ' + c)])""")
    assert missing == []

def test_drag_parts_onto_the_tractor(game):
    """real touch drags: every tractor part dropped on its place, then the win"""
    g = game(size=(390, 844)); g.open_level(0)
    cdp = g.ctx.new_cdp_session(g.page)
    def touch(kind, x=None, y=None):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if x is None else [{'x': x, 'y': y}]})
    for part in ['rear', 'front', 'cab', 'hood', 'eyes', 'pipe', 'backhoe']:
        g.js("id => items.find(x => x._it.id === id).scrollIntoView({inline: 'center'})", part); g.wait(400)
        sx, sy = g.js("id => { const r = items.find(x => x._it.id === id).getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; }", part)
        tx, ty = g.js("k => { const q = slotRect(k); return [q.x + q.w/2, q.y + q.h/2]; }", part)
        touch('touchStart', sx, sy)
        for i in range(1, 5): touch('touchMove', sx, sy - 6*i); g.wait(16)
        lift = g.js('drag ? drag.lift : -1'); assert lift >= 0, f'drag did not start for {part}'
        for i in range(1, 11): touch('touchMove', sx + (tx - sx)*i/10, (sy - 24) + ((ty + lift) - (sy - 24))*i/10); g.wait(16)
        touch('touchEnd'); g.wait(500)
    assert g.js('Object.keys(filled).length') == 7
    g.wait(1500); assert g.js("stage.classList.contains('done')")

@pytest.mark.parametrize('i,machine', list(enumerate(MACHINES)))
def test_finale(game, i, machine):
    """the finale show runs to the end, sounds play, the horn sounds once — at the very end"""
    g = game(); g.js('loadFx()'); g.wait(1200)
    g.js("window._fx = []; const pf = playFx; playFx = (n, v) => { _fx.push(n); return pf(n, v); }")
    g.open_level(i); g.finish_level(); g.wait(4800)
    g.js('_fx = []; act()'); g.wait(500)
    assert g.js('driving'), 'the show did not start'
    for _ in range(60):
        g.wait(500)
        if not g.js('driving'): break
    assert not g.js('driving'), 'the show did not finish in 30 s'
    fx = g.js('_fx')
    assert fx.count('honk') == 1 and fx[-1] == 'honk', fx
    assert g.js("stage.style.transform === '' && stage.style.opacity === '' && fxl.innerHTML === ''"), 'the stage was not tidied up'
