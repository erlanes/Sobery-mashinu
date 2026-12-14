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
    missing = g.js("""LEVELS.flatMap(L => [...L.parts.filter(p => VOICE[p.id] && !CLIPS[VOICE[p.id]] && !KID_CLIPS[VOICE[p.id]]).map(p => p.id),
                                        ...Object.values(L.phrases).flat().filter(c => !CLIPS[c] && !KID_CLIPS[c]).map(c => 'phrase ' + c)])""")
    assert missing == []

def touch_screen(g):
    cdp = g.ctx.new_cdp_session(g.page)
    def touch(kind, x=None, y=None):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if x is None else [{'x': x, 'y': y}]})
    return touch

def part_center(g, part):
    g.js("id => items.find(x => x._it.id === id).scrollIntoView({inline: 'center'})", part); g.wait(400)
    return g.js("id => { const r = items.find(x => x._it.id === id).getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; }", part)

TRACTOR = ['rear', 'front', 'cab', 'engine', 'hood', 'eyes', 'pipe', 'backhoe']

@pytest.mark.parametrize('size', [(390, 844), (1180, 820)])
def test_drag_parts_onto_the_tractor(game, size):
    """real touch drags: the finger goes up, down or slantwise — or holds a moment and goes sideways — and the part
    is picked up; every tractor part dropped on its place, then the win"""
    g = game(size=size); g.open_level(0); touch = touch_screen(g)
    # (dx, dy, hold): hold = a short still press first; without it the move itself must pick the part up
    ways = [(0, -1, 0), (0, 1, 0), (1, -1, 0), (0, -1, 0), (-1, 1, 0), (1, 1, 0), (1, 0, 1), (-1, 0, 1)]
    for part, (wx, wy, hold) in zip(TRACTOR, ways):
        sx, sy = part_center(g, part)
        tx, ty = g.js("k => { const q = slotRect(k); return [q.x + q.w/2, q.y + q.h/2]; }", part)
        g.js(f'HOLD_MS = {150 if hold else 60000}')
        touch('touchStart', sx, sy)
        if hold: g.wait(300)
        for i in range(1, 5): touch('touchMove', sx + 4*i*wx, sy + 4*i*wy); g.wait(16)
        lift = g.js('drag ? drag.lift : -1'); assert lift >= 0, f'drag did not start for {part} moving {(wx, wy, hold)}'
        x0, y0 = sx + 16*wx, sy + 16*wy
        for i in range(1, 11): touch('touchMove', x0 + (tx - x0)*i/10, y0 + ((ty + lift) - y0)*i/10); g.wait(16)
        touch('touchEnd'); g.wait(500)
    assert g.js('Object.keys(filled).length') == len(TRACTOR)
    g.wait(1500); assert g.js("stage.classList.contains('done')")

@pytest.mark.parametrize('size', [(390, 844), (1180, 820), (844, 390)])
def test_tray_still_scrolls(game, size):
    """a sideways swipe scrolls the strip — over the parts or under them — and so do the arrows (shown on touch
    screens too); the short landscape strip has no room under the parts"""
    g = game(size=size); g.open_level(0); touch = touch_screen(g)
    assert g.js('tray.scrollWidth > tray.clientWidth + 4'), 'the strip has nothing to scroll'
    g.js('tray.scrollLeft = 0'); g.wait(700)
    assert g.js("getComputedStyle(tarrR).display") == 'flex', 'the forward arrow is not shown'
    r = g.js("(() => { const r = tarrR.getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; })()")
    touch('touchStart', *r); touch('touchEnd'); g.wait(900)
    assert g.js('tray.scrollLeft') > 40, 'the arrow did not scroll the strip'
    assert g.js("getComputedStyle(tarrL).display") == 'flex', 'the back arrow is not shown'
    if not g.js("document.body.classList.contains('short')"):
        g.js('tray.scrollLeft = tray.scrollWidth'); g.wait(300)
        x, y = g.js("""(() => { const t = tray.getBoundingClientRect(), b = t.bottom - tray.clientTop;
            const r = items.map(d => d.getBoundingClientRect()).find(r => r.left > t.left + 80 && r.right < t.right - 80);
            return [(r.left + r.right)/2, (r.bottom + b)/2]; })()""")
        before = g.js('tray.scrollLeft')
        touch('touchStart', x, y)
        for i in range(1, 13): touch('touchMove', x + 15*i, y); g.wait(16)
        touch('touchEnd'); g.wait(700)
        assert g.js('drag') is None, 'a swipe under the parts picked one up'
        assert g.js('tray.scrollLeft') < before - 40, 'a swipe on the strip did not scroll it'
    g.js('tray.scrollLeft = tray.scrollWidth'); g.wait(300)
    x, y = g.js("""(() => { const t = tray.getBoundingClientRect();
        const r = items.map(d => d.getBoundingClientRect()).find(r => r.left > t.left + 80 && r.right < t.right - 80);
        return [(r.left + r.right)/2, (r.top + r.bottom)/2]; })()""")
    before = g.js('tray.scrollLeft')
    touch('touchStart', x, y)
    for i in range(1, 13): touch('touchMove', x + 15*i, y + i); g.wait(16)
    touch('touchEnd'); g.wait(700)
    assert g.js('drag') is None, 'a sideways swipe over a part picked it up'
    assert g.js('tray.scrollLeft') < before - 40, 'a sideways swipe over a part did not scroll the strip'

def test_easy_tap_places_parts(game):
    """easy mode: a tap puts the part on its place (eyes wait for the hood); normal mode: a tap places nothing"""
    g = game(size=(390, 844)); touch = touch_screen(g)
    g.open_level(0)
    sx, sy = part_center(g, 'cab'); touch('touchStart', sx, sy); touch('touchEnd'); g.wait(1500)
    assert g.js('Object.keys(filled).length') == 0
    assert g.js("items.some(d => d._it.id === 'engine')") and g.js("ghostEls.hood.style.display") == 'none'   # normal: the engine is to be put in
    g.js("home.click()"); g.wait(600)
    g.js("document.querySelector('.mode[data-m=easy]').click()"); assert g.js('easyMode')
    g.open_level(0)
    # the engine already stands under the hood: not in the tray, the hood's place is shown
    assert g.js("filled.engine") and g.js("partEls.engine.classList.contains('on')")
    assert not g.js("items.some(d => d._it.id === 'engine')") and g.js("ghostEls.hood.style.display") == ''
    sx, sy = part_center(g, 'eyes'); touch('touchStart', sx, sy); touch('touchEnd'); g.wait(1500)
    assert g.js('filled.eyes') is None and g.js('drag') is None, 'the eyes went on before the hood'
    for n, part in enumerate([p for p in TRACTOR if p != 'engine'], 2):   # 1: the engine, ready
        sx, sy = part_center(g, part)
        touch('touchStart', sx, sy)
        if n == 4: g.wait(400)   # a slow press, let go on the spot
        if n == 6:   # a shaky press: the finger slides a little
            for i in range(1, 6): touch('touchMove', sx + 2*i, sy - 4*i); g.wait(16)
        touch('touchEnd'); g.wait(1800)
        assert g.js('Object.keys(filled).length') == n, f'{part} was not placed by a tap'
    g.wait(800); assert g.js("stage.classList.contains('done')")

@pytest.mark.parametrize('size', [(844, 390), (390, 844)])
def test_slow_press_in_normal_mode_does_nothing(game, size):
    """normal mode: a slow press let go on the spot puts the part back — no red cross, nothing placed by itself"""
    g = game(size=size); touch = touch_screen(g)
    for i in range(len(MACHINES)):
        if i: g.js("home.click()"); g.wait(600)
        g.open_level(i)
        g.js("window._marks = 0; if(!window._mark0){ window._mark0 = mark; mark = (...a) => { _marks++; return _mark0(...a); }; } 0")
        for part in g.js('L.parts.map(p => p.id)'):
            sx, sy = part_center(g, part)
            touch('touchStart', sx, sy); g.wait(300)
            touch('touchMove', sx + 6, sy - 5); touch('touchEnd'); g.wait(500)
        assert g.js('Object.keys(filled).length') == 0 and g.js('_marks') == 0, f'level {i}: a slow press placed a part or showed a mark'

def test_mouse_picks_a_part_and_scrolls(game):
    """computer, like a finger: dragging a part up picks it up; dragging sideways — over a part or the strip — scrolls"""
    g = game(size=(1180, 820)); g.open_level(0); m = g.page.mouse
    sx, sy = part_center(g, 'cab')
    m.move(sx, sy); m.down(); m.move(sx + 10, sy - 40, steps=4)
    assert g.js('drag !== null'), 'a mouse drag up did not pick the part up'
    m.up(); g.wait(600)
    for where in ('part', 'strip'):
        g.js('tray.scrollLeft = tray.scrollWidth'); g.wait(300)
        x, y = g.js("""w => { const t = tray.getBoundingClientRect();
            const r = items.map(d => d.getBoundingClientRect()).find(r => r.left > t.left + 80 && r.right < t.right - 80);
            return w === 'part' ? [(r.left + r.right)/2, (r.top + r.bottom)/2] : [(r.left + r.right)/2, t.bottom - 10]; }""", where)
        before = g.js('tray.scrollLeft')
        m.move(x, y); m.down(); m.move(x + 120, y, steps=6); m.up(); g.wait(100)
        assert g.js('drag') is None and g.js('tray.scrollLeft') < before - 60, f'a sideways mouse drag on the {where} did not scroll'

NO_HONK = {'rocket'}   # finales that end without the honk, by the author's decision

@pytest.mark.parametrize('i,machine', list(enumerate(MACHINES)))
def test_finale(game, i, machine):
    """the finale show runs to the end, sounds play, the horn sounds once — at the very end"""
    g = game(); g.js('loadFx()'); g.wait(1200)
    g.js("window._fx = []; const pf = playFx; playFx = (n, v) => { _fx.push(n); return pf(n, v); }")
    g.open_level(i); g.finish_level(); g.wait(4800)
    vb = g.js("document.querySelector('#bg svg').getAttribute('viewBox')")
    g.js('_fx = []; act()'); g.wait(500)
    assert g.js('driving'), 'the show did not start'
    for _ in range(60):
        g.wait(500)
        if not g.js('driving'): break
    assert not g.js('driving'), 'the show did not finish in 30 s'
    fx = g.js('_fx')
    if machine in NO_HONK: assert 'honk' not in fx, fx      # the author asked for no honk here
    else: assert fx.count('honk') == 1 and fx[-1] == 'honk', fx
    assert g.js("stage.style.transform === '' && stage.style.opacity === '' && fxl.innerHTML === ''"), 'the stage was not tidied up'
    g.wait(800)   # the camera zooms back in
    assert g.js("document.querySelector('#bg svg').getAttribute('viewBox')") == vb, 'the background did not come back'

ROLLER_SIZES = [(1180, 820), (390, 844), (844, 390)]

@pytest.mark.parametrize('size', ROLLER_SIZES)
def test_roller_camera_follows(game, size):
    """roller: it paves all the time and the camera rides along over a looping background (#27): the new road is drawn
    into the background picture, never fades, its end stays right behind the drum, the first road floats out on the left,
    the sky stands; after one turn of the picture everything is back where it was; «home» in the middle tidies up"""
    g = game(size=size); g.open_level(MACHINES.index('roller')); g.finish_level(); g.wait(4800)
    vb = g.js("document.querySelector('#bg svg').getAttribute('viewBox')")
    r = g.js("""() => new Promise(res => { const t0 = performance.now(), bg = document.getElementById('bg'); let n = 0, last = -1e9;
        const out = {gaps: [], bad: [], panned: false, leftOut: false, eDown: false, farMoved: false, noWorld: false};
        act();
        (function f(){ const now = performance.now() - t0, w = document.querySelector('#bg .fxbg'), t = topEl.getBoundingClientRect(), q = stage.getBoundingClientRect();
          if(!(q.top >= t.top - 1 && q.bottom <= t.bottom + 1)) out.bad.push(['outside', Math.round(now)]);
          if(bgOff > 0 && !w) out.noWorld = true;
          if(w){ const E = +w.getAttribute('data-e'), m = bgMap(), o = [w, w.parentNode, bg].map(e => getComputedStyle(e).opacity).join();
            if(o !== '1,1,1' || bg.getAnimations({subtree: true}).length) out.bad.push(['fades', o, Math.round(now)]);
            if(E < last - 1e-6) out.eDown = true; last = E;
            if(E > 562) out.gaps.push(m.x(E) - (lrect(stage).left - lrect(fxl).left));   // road end vs the roller, on screen
            if(bgOff > 0) out.panned = true;
            if(m.x(560) < 0) out.leftOut = true;
            const fx = lrect(bg.querySelector('.far')).left - lrect(fxl).left;   // the sky, in the scene's own pixels
            if(Math.abs(fx - (out.far0 === undefined ? (out.far0 = fx) : out.far0)) > 1) out.farMoved = true; }
          if(!driving){ out.total = Math.round(now); return res(out); }
          requestAnimationFrame(f); })(); })""")
    assert not r['bad'], r['bad'][:5]
    assert not r['noWorld'], 'the background slid without the new road in it'
    assert not r['eDown'], 'the road got shorter'
    assert r['gaps'] and max(r['gaps']) - min(r['gaps']) <= 2, f'the road end does not keep to the roller: {min(r["gaps"]):.1f}..{max(r["gaps"]):.1f}'
    assert r['panned'], 'the background did not slide while the roller paved'
    assert r['leftOut'], 'the road did not float out of the picture on the left'
    assert not r['farMoved'], 'the sky moved'
    assert r['total'] <= (12000 if size == (390, 844) else 11000), f'the show is too long: {r["total"]} ms'
    tidy = "bgOff === 0 && !document.querySelector('#bg .fxbg') && !document.querySelector('#bg .far').hasAttribute('transform') && fxl.innerHTML === '' && stage.style.transform === '' && stage._pan === undefined"
    assert g.js(tidy), 'the show did not tidy up'
    g.wait(800)   # the camera zooms back in
    assert g.js("document.querySelector('#bg svg').getAttribute('viewBox')") == vb, 'the background did not come back'
    # «home» in the middle of the drive
    g.js('act()'); g.wait(4000)
    assert g.js('bgOff > 0 && !!document.querySelector("#bg .fxbg")'), 'the roller is not on its way at 4 s'
    g.js('stopDrive()'); g.wait(100)
    assert g.js(tidy + ' && camK === 1'), 'home did not tidy up'
    assert g.js("document.querySelector('#bg svg').getAttribute('viewBox')") == vb, 'the background did not come back'

@pytest.mark.parametrize('size', ROLLER_SIZES)
def test_roller_loop_is_seamless(game, size):
    """roller: the background with the new road in it is the very same picture at the start of the drive and one turn
    (BG_T units) further on, where the show ends — so nothing jumps when it is put back (#27)"""
    from io import BytesIO
    from PIL import Image, ImageChops
    g = game(size=size); g.open_level(MACHINES.index('roller')); g.finish_level(); g.wait(4800)
    g.js("hideHand(); const kz = clamp(topEl.clientWidth / (stage.offsetWidth * 1.8), .58, 1); if(kz < .97) camZoom(kz, 0)"); g.wait(300)
    g.page.add_style_tag(content='body *{visibility:hidden !important} #bg, #bg *{visibility:visible !important}')
    shot = lambda: Image.open(BytesIO(g.page.locator('#bg').screenshot())).convert('RGB')
    def diff(x, y):
        d = ImageChops.difference(x, y)
        r, gr, b = d.split(); m = ImageChops.lighter(ImageChops.lighter(r, gr), b)   # the biggest difference of the three colours
        return m.getextrema()[1], sum(m.histogram()[9:])
    rest = shot()
    g.js('rollerWorld(560)'); g.wait(150); start = shot()
    g.js('rollerWorld(560 + BG_T); bgPan(BG_T, 0)'); g.wait(150); turn = shot()
    for name, im in (('start', start), ('one turn on', turn)):
        mx, n = diff(rest, im)
        assert mx <= 24 and n <= 10, f'{name}: the picture differs (max {mx}, {n} pixels)'
    g.js('bgPan(0); bgTidy(); camZoom(1, 0)')

@pytest.mark.parametrize('size', [(390, 844), (844, 390)])
def test_camera_rises_into_space_and_comes_back(game, size):
    """the vertical camera for the rocket (#29): bgRise moves the background picture down in both fitBg branches
    (narrow and wide), spaceAbove draws space over it, the strip over a pulled-back camera goes dark with it;
    endAct and stopDrive (home) put the picture, the space and the strip back"""
    g = game(size=size); g.open_level(0); g.finish_level(); g.wait(4800)
    vb = g.js("document.querySelector('#bg svg').getAttribute('viewBox')")
    def risen(units, was):   # only y of the viewBox changed (x and the width depend on the zoom)
        v = g.js("document.querySelector('#bg svg').getAttribute('viewBox')").split()
        return v[0] == was.split()[0] and float(v[1]) == -units and v[2:] == was.split()[2:]
    tidy = ("bgOffY === 0 && !document.querySelector('#bg .fxbg') && topEl.style.background === ''"
            " && document.querySelector('#bg svg').getAttribute('viewBox') === " + repr(vb))
    # 1. pulled back (as on a phone), risen, then the show ends
    g.js("window._a = startAct(); camZoom(.7, 0)")
    vbz = g.js("document.querySelector('#bg svg').getAttribute('viewBox')")
    g.js("window._sp = spaceAbove(); bgRise(1500)"); g.wait(100)
    assert risen(1500, vbz), 'the background did not go down'
    assert g.js("_sp === document.querySelector('#bg svg > .fxbg.space') && _sp.querySelectorAll('.star').length >= 60"
                " && !!_sp.querySelector('.planet') && !!_sp.querySelector('.moon')"), 'no space with stars, planet and moon'
    assert g.js("Math.abs(bgMap().y(-1500)) < 1"), 'bgMap does not know the camera went up'
    assert g.js("topEl.style.background.includes('gradient') && !topEl.style.background.includes('rgb(90, 184, 245)')"), \
        'the strip over the pulled-back camera stayed blue'
    g.js("endAct(_a)"); g.wait(800)
    assert g.js(tidy + " && camK === 1"), 'endAct did not put the background back'
    # 2. no pull-back (startAct({zoom:false})), risen, the strip recoloured by hand, then «home»
    g.js("window._a = startAct({zoom: false}); spaceAbove({stars: 70}); bgRise(800); topSky('#0a1235')"); g.wait(100)
    assert g.js('camK') == 1, 'startAct({zoom:false}) pulled the camera back'
    assert risen(800, vb) and g.js("topEl.style.background !== ''")
    g.js("stopDrive()"); g.wait(100)
    assert g.js(tidy), 'home did not put the background back'

@pytest.mark.parametrize('size', [(1180, 820), (390, 844)])
def test_rocket_finale_home_mid_flight_tidies_up(game, size):
    """rocket (#29): «home» in the middle of the flight puts everything back — the camera, space, the flames and smoke,
    the stage, the strip over the scene, the countdown lamps, the roar; nothing moves on after it"""
    g = game(size=size); g.open_level(MACHINES.index('rocket')); g.finish_level(); g.wait(4800)
    vb = g.js("document.querySelector('#bg svg').getAttribute('viewBox')")
    lamps = "[1, 2, 3].map(i => document.querySelector('#bg #lamp' + i).getAttribute('fill')).join()"
    unlit = g.js(lamps)
    g.js('act()'); g.wait(7500)
    assert g.js("driving && bgOffY > 0 && !!document.querySelector('#bg .space') && fxl.children.length > 0"
                " && stage.style.transform !== ''"), 'the rocket is not flying at 7.5 s'
    assert g.js(lamps) != unlit and g.js('loops.length') > 0, 'no lit lamps or no roar during the flight'
    tidy = ("bgOffY === 0 && !document.querySelector('#bg .fxbg') && fxl.innerHTML === '' && fxf.innerHTML === ''"
            " && stage.style.transform === '' && stage.style.opacity === '' && topEl.style.background === ''"
            " && topEl.style.overflow === '' && loops.length === 0 && camK === 1 && !driving"
            " && !document.querySelector('#bg [data-off]')")
    g.js('stopDrive()'); g.wait(150)
    assert g.js(tidy), 'home did not tidy up'
    g.wait(600)   # no frame of the show runs on after it
    assert g.js(tidy), 'the show went on after home'
    assert g.js(lamps) == unlit, 'the countdown lamps stayed lit'
    assert g.js("document.querySelector('#bg svg').getAttribute('viewBox')") == vb, 'the background did not come back'

def test_truck_body_lifts_without_a_jump(game):
    """the dump body that lifts in the finale is cut out of the finished picture: putting it in changes nothing
    on screen; «home» in the middle of the lift takes it out and puts the whole picture back (#14)"""
    from io import BytesIO
    from PIL import Image, ImageChops, ImageStat
    g = game(); g.open_level(MACHINES.index('truck')); g.finish_level(); g.wait(4800)
    g.js('hideHand()')   # the pointing hand must not come up between the shots
    shot = lambda: Image.open(BytesIO(g.page.locator('#stage').screenshot())).convert('RGB')
    def diff(x, y): return sum(ImageStat.Stat(ImageChops.difference(x, y)).mean) / 3
    before = shot(); g.wait(300); again = shot()
    g.js('window._rig = dumpRig(); 0'); g.wait(400)
    rigged = shot()
    g.js('_rig.done(); delete window._rig; 0'); g.wait(300)
    # measured: still 0.01, rigged 0.55 (WebP), the old switch to the separate parts 13.5
    assert diff(before, again) < .2, 'the finished truck is not standing still'
    assert diff(before, rigged) < 1, f'the picture changes when the dump body is cut out: {diff(before, rigged):.2f}'
    assert diff(before, shot()) < .2, 'the picture is not the same after the rig is taken out'
    # the finale itself: «home» while the body is up
    kids = g.js("stage.querySelector('svg').children.length")
    href = g.js("stage.querySelector('svg image.final').getAttribute('href')")
    g.js('act()'); g.wait(1500)
    assert g.js('!!window._actRig'), 'the body is not lifted from the cut-out picture'
    assert g.js("stage.querySelector('svg image.final').getAttribute('href')") != href
    g.js('stopDrive()'); g.wait(100)
    assert g.js('window._actRig') is None
    assert g.js("stage.querySelector('svg').children.length") == kids, 'the dump body was left on the stage'
    assert g.js("stage.querySelector('svg image.final').getAttribute('href')") == href, 'the whole picture was not put back'
    assert g.js('camK') == 1, 'the camera did not come back'

@pytest.mark.parametrize('size', [(844, 390), (390, 844), (1180, 820)])
def test_menu_cards_fit_the_screen(game, size):
    """every machine card in the menu is fully on screen: nothing to scroll for, even on a low landscape phone"""
    g = game(size=size)
    out = g.js("""[...document.querySelectorAll('.lvl')].map((c, i) => [i, c.getBoundingClientRect()])
        .filter(([i, r]) => r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5).map(([i]) => i)""")
    assert g.js("document.querySelectorAll('.lvl').length") == len(MACHINES)
    assert out == [], f'cards off screen: {out}'

def test_voice_hints_first_part_and_another_wheel(game):
    """a part that must wait says what goes first; a second wheel of the same kind is «Ещё одно колесо»"""
    g = game()
    order = {m: i for i, m in enumerate(MACHINES)}
    # the shark: shock absorbers wait for the frame, the fin waits for the shark body
    g.open_level(order['shark'])
    assert g.js("blockedBy(L.parts.find(p => p.scene === 'shockL'))") == 'frame'
    assert g.js("blockedBy(L.parts.find(p => p.scene === 'fin'))") == 'body'
    g.js("sayFirst('frame')"); assert g.js("labelEl.textContent") == 'Сначала: Рама'
    wheel = "L.parts.find(p => /wheel/.test(p.type))"
    assert g.js(f"labelFor({wheel})") == 'Колесо'
    g.js("filled.wheelR = true"); assert g.js(f"labelFor({wheel})") == 'Ещё одно колесо'
    g.js("filled.frame = true"); assert g.js("blockedBy(L.parts.find(p => p.scene === 'shockL'))") is None
    g.js("home.click()"); g.wait(600)
    # the engine goes in first, then the hood / cab covers it (tractor, truck, water truck, roller)
    for m, cover in (('tractor', 'hood'), ('truck', 'cab'), ('water', 'cab'), ('roller', 'body')):
        g.open_level(order[m])
        assert g.js(f"blockedBy(L.parts.find(p => p.scene === '{cover}'))") == 'engine', m
        assert g.js("L.parts.some(p => p.id === 'engine') && !L.wrong.includes('motor')"), m   # no boat motor beside the engine
        g.js("home.click()"); g.wait(600)
    g.open_level(order['tractor']); g.js("sayFirst('engine')"); assert g.js("labelEl.textContent") == 'Сначала: Мотор'
    g.js("home.click()"); g.wait(600)
    # the rocket: every part waits for the body; wings and doors are named by their side
    g.open_level(order['rocket'])
    assert g.js("blockedBy(L.parts.find(p => p.id === 'rfin1'))") == 'body'
    assert g.js("SLOTS.finL.name") == 'Левое крыло' and g.js("SLOTS.doorR.name") == 'Правая дверь'
    # left and right are different parts: the name is said when the part is picked up, and it fits only its own side
    assert g.js("labelFor(L.parts.find(p => p.id === 'rfin1'))") == 'Левое крыло'
    assert g.js("labelFor(L.parts.find(p => p.id === 'rdoor2'))") == 'Правая дверь'
    assert g.js("SLOTS.finL.type !== SLOTS.finR.type && SLOTS.doorL.type !== SLOTS.doorR.type")

def test_voice_clips_end_quietly(game):
    """no click after a phrase: the last 10 ms of every recording are quiet (the noise filters once left full-scale garbage there)"""
    g = game()
    loud = g.js("""(async () => {
      const c = new OfflineAudioContext(1, 44100, 44100), out = [];
      for(const v in VOICES) for(const n in VOICES[v]){
        const bin = atob(VOICES[v][n]), u = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
        const d = (await c.decodeAudioData(u.buffer)).getChannelData(0), k = Math.round(d.length - 0.01*44100);
        let pk = 0, end = 0; for(let i=0;i<d.length;i++){ const a = Math.abs(d[i]); if(a > pk) pk = a; if(i >= k && a > end) end = a; }
        if(end > 0.1*pk) out.push(v + ':' + n);
      }
      return out; })()""")
    assert loud == []

def test_voice_switch_son_and_dad(game):
    """the menu switches the voice; the son's takes are used where he has recorded them, dad's everywhere else"""
    g = game()
    assert g.js("voiceSet") == 'dad' and g.js("takes('wheel')") == ['dad:wheel']
    g.js("document.querySelector('.vc[data-v=kid]').click()")
    assert g.js("voiceSet") == 'kid' and g.js("localStorage.getItem('voice')") == 'kid'
    assert g.js("document.querySelector('.vc[data-v=kid]').classList.contains('on')")
    assert g.js("takes('wheel')") == ['kid:wheel', 'kid:wheel_2', 'kid:wheel_3', 'kid:wheel_4']   # several takes: one is picked at random
    assert g.js("takes('rfinL')") == ['dad:rfinL']                     # not recorded by the son: dad says it
    assert g.js("hasClip('press')") and not g.js("CLIPS.press")        # «Нажимай» exists only in the son's voice
    # praise: only the son's «Молодец», never mixed with dad's
    g.js("L = LEVELS[0]")
    for _ in range(6):
        g.js("playPhrase('good')"); assert g.js("lastTake[lastPhrase.good]").startswith('kid:')
    # the dog's own intro («Давай соберём собаку») exists only in the son's voice and wins over the common one
    g.js("L = LEVELS.find(l => l.phrases.intro.includes('introDog'))"); g.js("playPhrase('intro')"); assert g.js("lastPhrase.intro") == 'introDog'
    # the second wheel: the son says «Колесо» again, not dad's «Ещё одно колесо»
    g.js("L = LEVELS.find(l => l.parts.some(p => p.id === 'wheel1')); SLOTS = L.slots; filled = {}; filled[L.parts.find(p => p.id === 'wheel1').scene] = true")
    g.js("playVoice('wheel2')"); assert g.js("lastTake.wheel").startswith('kid:wheel') and not g.js("lastTake.wheel2")
    # every file of the son's is a known role (a typo in a file name would never be heard)
    assert g.js("Object.keys(KID_CLIPS).map(k => k.replace(/_\\d+$/, '')).filter(k => !CLIPS[k] && !Object.values(VOICE).includes(k) && !LEVELS.some(L => Object.values(L.phrases).flat().includes(k)) && k !== 'press')") == []
    g.js("document.querySelector('.vc[data-v=dad]').click()")
    assert g.js("voiceSet") == 'dad' and g.js("takes('wheel')") == ['dad:wheel']
