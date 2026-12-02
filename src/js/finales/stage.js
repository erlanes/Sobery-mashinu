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
    const m = L.bg.match(/stop-color="(#[0-9a-fA-F]{3,6})"/); topEl.style.background = m ? m[1] : '';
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
// take out what a show drew into the background picture itself (the roller's road: `#bg .fxbg`)
function bgTidy(){ document.querySelectorAll('#bg .fxbg').forEach(e=>e.remove()); }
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
function startAct(){
  driving = true; hideHand(); audio(); const tok = ++actTok;
  { const kz = clamp(topEl.clientWidth / (stage.offsetWidth * 1.8), .58, 1); camZoom(kz < .97 ? kz : 1, 900); }   // narrow screens: the camera pulls back
  const svg = stage.querySelector('svg'); actSpin = spinWhile(stage, svg, T);
  const bob = svg.animate([{transform:'translateY(0)'},{transform:'translateY(-1.2%)'},{transform:'translateY(0)'}],{duration:190,iterations:Infinity});
  return {tok, svg, bob};
}
function endAct(a){ stopLoops(); bgPan(0); bgTidy(); if(actSpin) actSpin(); actSpin = null; a.bob.cancel(); stage.style.transform = ''; delete stage._tx; delete stage._flip; delete stage._pan; fxl.innerHTML = ''; fxf.innerHTML = ''; topEl.style.overflow = ''; driving = false; camZoom(1, 700); scheduleHand(5000); }
function engine(v=.8, d=1.8){ if(!playFx('engine', v)) sndEngine(d); }

