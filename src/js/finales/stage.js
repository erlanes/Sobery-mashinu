// ---------- after the win: special show for some machines (roller paves, shark jumps a ramp, bull crashes and falls apart) ----------
const fxl = document.createElement('div'); fxl.id = 'fxl'; topEl.insertBefore(fxl, stage);
// the «camera»: background, effects and machine together; on narrow screens it pulls back during a show so everything fits
const cam = document.createElement('div'); cam.id = 'cam'; topEl.insertBefore(cam, document.getElementById('bg'));
const fxf = document.createElement('div'); fxf.id = 'fxf';   // effects in front of the machine (water that hides it)
cam.append(document.getElementById('bg'), fxl, stage, fxf);
var camK = 1, camT = 0;
function camZoom(kz, ms=900){
  const W = topEl.clientWidth, bg = document.getElementById('bg'); clearTimeout(camT); camK = kz;
  if(kz < 1){
    const bw = W/kz, l = (W - bw)/2 + 'px';   // the scene gets wider to fill the sides; the sky colour fills the top
    for(const el of [bg, fxl, fxf]) Object.assign(el.style, {left:l, right:'auto', width:bw+'px'});
    topEl.style.background = bgSky();
    fitBg();
  }
  cam.style.transition = ms ? `transform ${ms}ms ease-in-out` : 'none';
  cam.style.transform = kz < 1 ? `scale(${kz})` : '';
  if(kz >= 1) camT = setTimeout(()=>{ for(const el of [bg, fxl, fxf]) Object.assign(el.style, {left:'', right:'', width:''}); topEl.style.background = ''; fitBg(); }, ms);
}
// where a point of the background picture (its 1200x800 units) lies in the effect layer
function bgMap(){
  const b = document.getElementById('bg'), sv = b.querySelector('svg'), vb = (sv.getAttribute('viewBox')||'0 0 1200 800').split(/[ ,]+/).map(Number);
  const bw = b.offsetWidth, bh = b.offsetHeight, s = Math.max(bw/vb[2], bh/vb[3]);   // «slice», centred, bottom-aligned
  return {x: x => (bw - vb[2]*s)/2 + (x - vb[0])*s, y: y => bh - (vb[1] + vb[3] - y)*s};
}
// slide the background picture sideways by `units` of its 1200x800 units (the camera follows a machine); bgPan(0) puts it back.
// farK: how fast its far layer `g.far` (sky, sun, clouds) goes along: 1 — with the rest, 0 — it stands still
function bgPan(units, farK=1){
  bgOff = units; fitBg();
  const f = document.querySelector('#bg .far'), d = units * (1 - farK);
  if(f){ if(d) f.setAttribute('transform', `translate(${d} 0)`); else f.removeAttribute('transform'); }
}
// take out what a show drew into the background picture itself (the roller's road, space over the launch pad: `#bg .fxbg`)
// and put out the lamps it lit (bgLampOn)
function bgTidy(){ bgLampsOff(); document.querySelectorAll('#bg .fxbg').forEach(e=>e.remove()); }
// light a lamp of the background picture (the rocket's countdown: #lamp1..#lamp3) with the colour in its data-on, with a
// soft glow (a `.fxbg.glow` circle put before `under`, so it lies under all the lamps); it keeps its own colour in data-off
function bgLampOn(l, under){
  if(!l || l.dataset.off) return;
  l.dataset.off = l.getAttribute('fill'); l.setAttribute('fill', l.dataset.on);
  (under || l).insertAdjacentHTML('beforebegin', `<circle class="fxbg glow" cx="${l.getAttribute('cx')}" cy="${l.getAttribute('cy')}" r="${+l.getAttribute('r') * 1.5}" fill="${l.dataset.on}" opacity=".45"/>`);
}
function bgLampsOff(){
  document.querySelectorAll('#bg [data-off]').forEach(l=>{ l.setAttribute('fill', l.dataset.off); l.removeAttribute('data-off'); });
  document.querySelectorAll('#bg .glow').forEach(e=>e.remove());
}
// the sky colour at the top of this level's background picture (its first gradient stop): the pulled-back camera fills the top with it
function bgSky(){ const m = L.bg.match(/stop-color="(#[0-9a-fA-F]{3,6})"/); return m ? m[1] : ''; }
// the colour of the strip over the scene while the camera is pulled back (camZoom): a colour, or none — the picture's sky
// colour (nothing at all at full size). endAct and stopDrive put it back (through bgRise(0))
function topSky(c){ topEl.style.background = c || (camK < 1 ? bgSky() : ''); }
// raise the camera by `units` of the background picture (its 1200x800 units): the picture goes down and what lies above
// its y=0 comes into sight (space, see spaceAbove). bgRise(0) puts it back; endAct and stopDrive call it.
// With the camera pulled back, the strip over the scene goes on with the colours of space (no blue band over the stars)
function bgRise(units){
  bgOffY = units; fitBg();
  if(!units || camK >= 1 || !document.querySelector('#bg .space')) return topSky('');
  const hs = topEl.clientHeight*(1 - camK), u = 800*(1/camK - 1);   // the strip: px on screen, units of the picture
  topSky(`linear-gradient(${[0, 1, 2, 3, 4, 5, 6].map(i => `${spaceColor(units + u*(1 - i/6))} ${(hs*i/6).toFixed(1)}px`).join(', ')})`);
}
// space over the background picture: from its own sky colour at y=0 the sky darkens to deep navy at y=-SPACE_H
const SPACE_H = 1600, SPACE_STOPS = [[0, ''], [.3, '#3f8fe0'], [.65, '#1d3f8f'], [1, '#0a1235']];   // '': the picture's sky colour
function spaceColor(h){   // the colour of space `h` units over y=0 of the picture
  const st = SPACE_STOPS.map(([o, c]) => [o, c || bgSky() || '#5ab8f5']), p = clamp(h / SPACE_H, 0, 1);
  let i = 1; while(i < st.length - 1 && st[i][0] < p) i++;
  const rgb = c => { c = c.slice(1); if(c.length === 3) c = c.replace(/./g, '$&$&'); return [0, 2, 4].map(j=>parseInt(c.substr(j, 2), 16)); };
  const a = rgb(st[i-1][1]), b = rgb(st[i][1]), t = (p - st[i-1][0]) / (st[i][0] - st[i-1][0]);
  return 'rgb(' + a.map((v, j)=>Math.round(v + (b[j] - v)*t)).join(',') + ')';
}
// draw space into the background picture, above its y=0 (picture units; the camera goes up there with bgRise): the darkening
// sky, twinkling stars, a ringed planet and a moon high up. It is a `.fxbg` group, so bgTidy (endAct, stopDrive) takes it out.
// opts: planet, moon — picture URLs (without them simple drawn ones); planetAt, moonAt — [cx, cy, width] in picture units
// (by default both are in sight on this screen, the planet about y=-2350, the moon about y=-2020); stars — how many (80).
// Returns the group (its parts: .planet, .moon, .star)
function spaceAbove(o={}){
  const sv = document.querySelector('#bg svg'); if(!sv) return null;
  sv.querySelectorAll(':scope > .space').forEach(e=>e.remove());
  const b = document.getElementById('bg'), a = b.clientWidth / Math.max(1, b.clientHeight);
  const vw = a > 1.5 ? Math.min(3600, 800*a) : Math.min(1200, 800*a);   // how much of the picture's width is in sight
  const pw = clamp(vw*.32, 160, 400), P = o.planetAt || [600 - vw*.3, -2350, pw], M = o.moonAt || [600 + vw*.3, -2020, pw*.55];   // to the sides of the rocket
  let seed = 11; const rn = () => (seed = seed*16807 % 2147483647) / 2147483647;   // the same sky every time
  let stars = '';
  for(let i = 0, n = o.stars || 80; i < n; i++){
    const x = 600 + (rn() - .5)*vw*1.1, y = -650 - rn()*2900, r = 2.5 + rn()*3.5, op = clamp((-y - 500)/900, .3, 1).toFixed(2);
    const st = `style="animation-duration:${(1.4 + rn()*1.8).toFixed(2)}s;animation-delay:${(-rn()*3).toFixed(2)}s" fill-opacity="${op}"`;
    stars += i % 6 ? `<circle class="star" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="${i % 4 ? '#fff' : '#fff59d'}" ${st}/>`
      : `<path class="star" d="M0 -${r*3} L${r*.7} -${r*.7} L${r*3} 0 L${r*.7} ${r*.7} L0 ${r*3} L-${r*.7} ${r*.7} L-${r*3} 0 L-${r*.7} -${r*.7} Z" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" fill="#fff9c4" ${st}/>`;
  }
  const pic = (url, [cx, cy, w], cls, drawn) => url
    ? `<image class="${cls}" href="${url}" x="${cx - w/2}" y="${cy - w/2}" width="${w}" height="${w}" preserveAspectRatio="xMidYMid meet"/>`
    : `<g class="${cls}" transform="translate(${cx} ${cy}) scale(${w/200})">${drawn}</g>`;
  const planet = '<path d="M-98 -6 A100 30 -14 0 1 98 -42" fill="none" stroke="#ffcc80" stroke-width="16" stroke-linecap="round"/>'
    + '<circle r="64" fill="#ff8a65" stroke="#d84315" stroke-width="6"/><path d="M-60 -18 Q0 -30 62 -14 M-63 14 Q0 2 63 18" fill="none" stroke="#ffab91" stroke-width="12" stroke-linecap="round"/>'
    + '<path d="M-98 -6 A100 30 -14 0 0 98 -42" fill="none" stroke="#ffcc80" stroke-width="16" stroke-linecap="round"/>';
  const moon = '<circle r="92" fill="#eceff1" stroke="#90a4ae" stroke-width="8"/><g fill="#cfd8dc" stroke="#b0bec5" stroke-width="4">'
    + '<circle cx="-30" cy="-28" r="22"/><circle cx="34" cy="10" r="16"/><circle cx="-12" cy="42" r="12"/><circle cx="44" cy="-40" r="9"/></g>';
  const html = `<g class="fxbg space"><linearGradient id="spaceG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${-SPACE_H}">`
    + SPACE_STOPS.map(([f, c]) => `<stop offset="${f}" stop-color="${c || bgSky() || '#5ab8f5'}"/>`).join('') + '</linearGradient>'
    + '<rect x="-1800" y="-4400" width="4800" height="4404" fill="url(#spaceG)"/>' + stars
    + pic(o.moon, M, 'moon', moon) + pic(o.planet, P, 'planet', planet) + '</g>';
  const d = sv.querySelector(':scope > defs');
  if(d) d.insertAdjacentHTML('afterend', html); else sv.insertAdjacentHTML('afterbegin', html);   // behind the whole picture
  return sv.querySelector(':scope > .space');
}
// a rectangle in the effect layer's own (unzoomed) pixels, kept in screen-like numbers so the shows can use it as before
function lrect(el){
  const F = fxl.getBoundingClientRect(), z = F.width / Math.max(1, fxl.offsetWidth), R = el.getBoundingClientRect();
  const left = F.left + (R.left - F.left)/z, top = F.top + (R.top - F.top)/z, width = R.width/z, height = R.height/z;
  return {left, top, width, height, right:left+width, bottom:top+height, x:left, y:top};
}
let actTok = 0, actSpin = null;
const sleep = ms => new Promise(r=>setTimeout(r, ms));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const ease = t => t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;
const sndBeep = (t=0) => tone(1100, t, .14, 'square', .07);
const sndThud = (t=0) => { tone(110, t, .2, 'sine', .35, 45); noise(t, .12, .2, 400, 1); };
const sndCrash = () => { noise(0, .5, .5, 700, .7); noise(.02, .35, .3, 2500, 1); tone(90, 0, .4, 'sine', .4, 40); [.18,.3,.45,.6,.8].forEach(t=>{ tone(500+Math.random()*900, t, .12, 'triangle', .1); noise(t, .08, .15, 3000, 2); }); };
// geometry of the machine at rest, in the coordinates of the play area
function geo(){
  const t = lrect(fxl), r = lrect(stage), s = r.width / T.view[2];
  const X = vx => r.left - t.left + (vx - T.view[0]) * s, Y = vy => r.top - t.top + (vy - T.view[1]) * s;
  const wb = T.spin ? Math.max(...T.spin.map(w=>w.y+w.h)) : T.view[1]+T.view[3];
  const ws = (T.spin||[]).map(w=>w.cx).sort((a,b)=>a-b);
  const k = 1;   // narrow screens: the camera pulls back instead (camZoom), so the machine keeps its size in the scene
  const gy0 = Y(wb), dz = 0;
  DEP = {k, dz};
  return {t, r, s, X, Y, W:t.width, gy:gy0 - dz, gy0, dz, vy: vy => gy0 - dz - (gy0 - Y(vy))*k, c0:r.left - t.left + r.width/2, k, rearX:ws[0], frontX:ws[ws.length-1]};
}
let DEP = {k:1, dz:0};
function pose(tx, lift=0, ang=0, k=1, f=1){   // f: 1 faces right, -1 faces left (mirrored), in between: turning round
  const d = DEP.k < 1 ? clamp((1-k)/(1-DEP.k), 0, 1) * DEP.dz : 0;
  stage._tx = tx; stage._k = k; stage._flip = f < 0 ? -1 : 1;
  stage.style.transform = `translate(${tx}px,${-(lift + d)}px) rotate(${ang}deg) scale(${k*f},${k})`; }
function svgEl(html, x, y, w, h, par=fxl){
  const d = document.createElement('div'); d.className = 'fxo';
  Object.assign(d.style, {left:x+'px', top:y+'px', width:w+'px', height:h+'px'});
  d.innerHTML = html; par.appendChild(d); return d;
}
// move along x over time with an easing; onFrame(tx, p) is called every frame
function glide(tok, dur, x0, x1, ez, onFrame){
  return new Promise(res=>{ const t0 = performance.now();
    (function f(now){ if(tok !== actTok) return res(false);
      const p = clamp((now - t0) / dur, 0, 1), x = x0 + (x1 - x0) * ez(p); onFrame(x, p);
      if(p < 1) requestAnimationFrame(f); else res(true); })(t0); });
}
// o.zoom === false: the camera does not pull back on narrow screens (a tall machine that flies up: rocket)
function startAct(o={}){
  driving = true; hideHand(); audio(); const tok = ++actTok;
  if(o.zoom !== false){ const kz = clamp(topEl.clientWidth / (stage.offsetWidth * 1.8), .58, 1); camZoom(kz < .97 ? kz : 1, 900); }   // narrow screens: the camera pulls back
  const svg = stage.querySelector('svg'); actSpin = spinWhile(stage, svg, T);
  const bob = svg.animate([{transform:'translateY(0)'},{transform:'translateY(-1.2%)'},{transform:'translateY(0)'}],{duration:190,iterations:Infinity});
  return {tok, svg, bob};
}
function endAct(a){ stopLoops(); bgPan(0); bgRise(0); bgTidy(); if(actSpin) actSpin(); actSpin = null; a.bob.cancel(); stage.style.transform = ''; delete stage._tx; delete stage._flip; delete stage._pan; fxl.innerHTML = ''; fxf.innerHTML = ''; topEl.style.overflow = ''; driving = false; camZoom(1, 700); scheduleHand(5000); }
function engine(v=.8, d=1.8){ if(!playFx('engine', v)) sndEngine(d); }

