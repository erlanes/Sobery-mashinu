// rocket: the countdown on the tower's lamps (red, yellow, green) with beeps; ignition — cartoon flames drawn in code
// under the nozzles (art.json `nozzles`), smoke clouds over the pad (art.json `smoke`), a rumble; lift-off — the rocket
// speeds up, the camera follows it up (bgRise) into space (spaceAbove: stars, the planet, the moon); the rocket flies
// past them, gets smaller and leaves at the top; the camera comes quickly back down, the pad rises from below with a new
// rocket on it, a little bounce. No honk at the end: the author asked for none for the rocket.

// flame layers from the outside in: colour, share of the nozzle width, share of the flame length
const RK_FLAME = [['#ff3d00', 1.06, 1], ['#ff9100', .84, .82], ['#ffd600', .6, .62], ['#fffde7', .32, .4]];

// the flames: a layer with the very same box and transform as the stage (so they stick to the nozzles, in the picture's
// own units), behind the rocket. draw(len): each flame `len` nozzle widths long, flickering every frame
function rocketFlames(g){
  const t = g.t, r = g.r, el = svgEl('', r.left - t.left, r.top - t.top, r.width, r.height);
  el.style.transformOrigin = '50% 100%';
  el.innerHTML = `<svg viewBox="${T.view.join(' ')}" width="100%" height="100%">`
    + T.nozzles.map(()=>RK_FLAME.map(([c], i)=>`<path fill="${c}"${i ? '' : ' stroke="#e65100" stroke-width="5" stroke-linejoin="round"'}/>`).join('')).join('') + '</svg>';
  const paths = [...el.querySelectorAll('path')], fl = T.nozzles.map(()=>1);
  return {el, draw(len){
    let i = 0;
    T.nozzles.forEach((n, j)=>{
      fl[j] += (.8 + Math.random()*.4 - fl[j]) * .55;               // flicker, a little smoothed
      const y0 = n.y - n.w*.2, L0 = Math.max(0, len * n.w * fl[j]);  // starts inside the nozzle: no gap under it
      for(const [, ws, ls] of RK_FLAME){
        const hw = n.w*.5*ws, L = L0*ls, jx = (Math.random() - .5)*n.w*.14*ws, x = n.x, f = v => v.toFixed(1);
        paths[i++].setAttribute('d', L < 1 ? '' : `M${f(x - hw)} ${f(y0)} C${f(x - hw*1.25)} ${f(y0 + L*.4)} ${f(x - hw*.45 + jx)} ${f(y0 + L*.78)} ${f(x + jx)} ${f(y0 + L)}`
          + ` C${f(x + hw*.45 + jx)} ${f(y0 + L*.78)} ${f(x + hw*1.25)} ${f(y0 + L*.4)} ${f(x + hw)} ${f(y0)} Z`);
      }
    });
  }};
}
// a smoke cloud (picture `src`, `w` px wide) anchored at x, y of `par`: by its bottom (bottom = true) or its centre.
// The outer box has no size, so its transform scales and moves the cloud about that point
function rocketPuff(par, src, x, y, w, flip, bottom){
  const d = document.createElement('div'); d.className = 'fxo'; Object.assign(d.style, {left:x+'px', top:y+'px', width:0, height:0});
  const im = new Image(); im.src = src; im.alt = ''; im.draggable = false;
  Object.assign(im.style, {position:'absolute', left:0, top:0, width:w+'px', maxWidth:'none', transform:`translate(-50%,${bottom ? -100 : -50}%)${flip ? ' scaleX(-1)' : ''}`});
  d.appendChild(im); par.appendChild(d); return d;
}
// the roar: synthesised noise (there is no recording of a rocket) — a low rumble with a hiss over it, looping; it is put in
// `loops` like a recorded loop, so stopLoops (endAct, stopDrive) fades it out by itself. Returns set(volume, hiss, seconds)
let rkNoise = null;
function rocketRoar(){
  const c = audio(); if(!c) return ()=>{};
  if(!rkNoise){ rkNoise = c.createBuffer(1, c.sampleRate*3, c.sampleRate); const d = rkNoise.getChannelData(0); for(let i=0;i<d.length;i++) d[i] = Math.random()*2 - 1; }
  const s = c.createBufferSource(), lo = c.createBiquadFilter(), hi = c.createBiquadFilter(), gh = c.createGain(), g = c.createGain();
  s.buffer = rkNoise; s.loop = true;
  lo.type = 'lowpass'; lo.frequency.value = 220; hi.type = 'bandpass'; hi.frequency.value = 1100; hi.Q.value = .5;
  gh.gain.value = .0001; g.gain.value = .0001;
  s.connect(lo).connect(g); s.connect(hi).connect(gh).connect(g); g.connect(c.destination);
  s.start(); s._g = g; loops.push(s);
  return (vol, hiss, sec=.3) => { const t = c.currentTime; g.gain.setTargetAtTime(Math.max(.0001, vol), t, sec); gh.gain.setTargetAtTime(Math.max(.0001, hiss), t, sec); };
}
const rkBeep = last => last ? (tone(1320, 0, .5, 'square', .08), tone(1760, 0, .5, 'sine', .08)) : tone(880, 0, .18, 'square', .08);

async function actRocket(){
  const a = startAct(), g = geo(), {tok} = a;
  a.bob.cancel();                                            // a rocket on its pad does not rock like a car on its wheels
  topEl.style.overflow = 'hidden';                           // flames and smoke under the pad stay off the parts tray
  spaceAbove({planet: T.planet, moon: T.moon});
  T.smoke.forEach(s=>{ new Image().src = s; });              // decode the clouds before they are needed
  const H = fxl.offsetHeight, top = H - H/camK, Hv = H/camK;  // the scene's height in sight; its top (above 0 when pulled back)
  const bm = bgMap(), u = bm.x(1) - bm.x(0);                 // px of the scene per unit of the background picture
  const Rt = g.r.top - g.t.top, rh = g.r.height, Rb = Rt + rh, rw = g.r.width, c0 = g.c0, sv = g.s;
  const noz = T.nozzles.reduce((m, n)=>n.w > m.w ? n : m), padY = g.Y(noz.y);   // the big middle nozzle stands on the pad
  // layers: the world (smoke on the pad, the smoke trail) goes down as the camera goes up; flames ride with the rocket
  const back = svgEl('', 0, 0, g.W, H), fl = rocketFlames(g), front = svgEl('', 0, 0, g.W, H, fxf);
  let R = 0;                                                 // the camera's rise, px of the scene
  const place = (tx, lift, k) => { pose(tx, lift, 0, k); fl.el.style.transform = stage.style.transform; };
  const rise = px => { R = px; bgRise(px / u); back.style.transform = front.style.transform = `translateY(${px.toFixed(1)}px)`; };
  const cloud = (par, x, w, x1, y1, s0, s1, ms, delay=0) => {
    const c = rocketPuff(par, T.smoke[[0, 3, 2, 0, 3][Math.floor(Math.random()*5)]], x, padY + rh*.05, w, x1 < x, true);
    c.animate([{transform:`translate(0,0) scale(${s0})`, opacity:.2}, {transform:`translate(${x1 - x}px,${y1}px) scale(${s1})`, opacity:1, offset:.25},
      {transform:`translate(${x1 - x}px,${y1}px) scale(${s1})`, opacity:1}], {duration:ms, delay, easing:'cubic-bezier(.2,.8,.3,1)', fill:'both'});
    return c;
  };

  // 1. the countdown: three lamps light one after another, a beep each (the last one higher and longer)
  const lamps = [1, 2, 3].map(i=>document.querySelector('#bg #lamp' + i));
  for(let i = 0; i < 3; i++){
    await sleep(i ? 850 : 800); if(tok !== actTok) return;   // the first one once a phone has pulled the camera back
    bgLampOn(lamps[i], lamps[0]); rkBeep(i === 2);
  }
  await sleep(450); if(tok !== actTok) return;

  // 2. ignition: the flames grow and flicker, the rocket shakes, smoke clouds roll out over the pad both ways
  const roar = rocketRoar(); roar(.35, .05, .5);
  for(let i = 0; i < 12; i++){
    const side = i % 2 ? 1 : -1, far = .3 + Math.random()*.7, w = rw*(.38 + Math.random()*.22);
    const x1 = c0 + side*(rw*.32 + far*Math.max(rw*.3, g.W/2 - rw*.3)), y1 = -Math.random()*rh*.12;
    cloud(back, c0 + side*rw*.12, w, x1, y1, .25, 1.1 + far*.6, 2600 + Math.random()*800, 250 + i*110);
  }
  for(let i = 0; i < 4; i++){                                // a few low ones in front, around the nozzles
    const side = i % 2 ? 1 : -1;
    cloud(front, c0 + side*rw*.1, rw*.3, c0 + side*rw*(.22 + i*.12), rh*.02, .2, 1 + i*.12, 2400, 700 + i*160);
  }
  let shake = 0, loud = false;
  const jig = () => (Math.random() - .5) * 2 * shake;
  if(!await glide(tok, 1700, 0, 1, t=>t, p=>{
    shake = rh*.007*p; fl.draw(.25 + 1.15*ease(p)); place(jig(), Math.abs(jig())*.3, 1);
    if(p > .5 && !loud){ loud = true; roar(.5, .15); }
  })) return;

  // 3. lift-off and up into space. The rocket speeds up all the time (h, px over the pad); the camera follows softly and
  // keeps it in sight: as it rises `cap` px on screen it gets smaller (to kA), so that the rocket with its flames fits under
  // the label, in the top four fifths of the screen and its smoke trail shows under it. High in space the camera slows down and
  // stops while the rocket keeps going, gets smaller still and leaves at the top. The moon and the planet go by
  const lab = document.getElementById('label'), labH = lab ? parseFloat(getComputedStyle(lab).fontSize)*1.25 + lab.offsetTop + 6 : 0;
  const mg = Math.max(Hv*.04, labH/camK), flame = noz.w*sv*2.6, kA = clamp((Hv*.82 - mg)/(rh + flame), .58, .8);   // under the «Урра!» label
  const cap = Math.max(8, Math.min(Rt + rh*(1 - kA) - top - mg, Hv*.4)), L0 = cap/2, sm = cap/2;
  const follow = h => { const d = h - L0; return d <= 0 ? 0 : d < 2*sm ? d*d/(4*sm) : d - sm; };
  const tS = 5400, RS = 2200*u, hS = RS + L0 + sm, A = 2*hS/(tS*tS), vS = A*tS;     // px, ms: the camera follows till tS
  const RE = 2950*u, DS = 2*(RE - RS)/vS;                    // then slows down evenly and stops at RE
  const out = Rb - top + flame + 20;                         // how far up the rocket must go on screen to be gone
  const camAt = t => t <= tS ? follow(A*t*t/2) : RS + vS*Math.min(t - tS, DS) - vS*Math.min(t - tS, DS)**2/(2*DS);
  let tOut = tS; while(A*tOut*tOut/2 - camAt(tOut) < out && tOut < tS + 6000) tOut += 20;   // when it is gone
  const D = Math.max(tOut, tS + DS) + 300;
  let lastPuff = 0, gone = false;
  sfx('whoosh', .5);
  if(!await glide(tok, D, 0, D, t=>t, t=>{
    const h = A*t*t/2, cam = camAt(t), lift = h - cam, p2 = clamp((t - tS)/(tOut - tS), 0, 1);
    shake = rh*.007*Math.max(0, 1 - t/1500);
    const k = (1 - (1 - kA)*ease(clamp(lift/cap, 0, 1))) * (1 - .5*p2*p2);
    rise(cam);
    if(!gone){
      fl.draw(1.4 + 1.1*clamp(t/1200, 0, 1)); place(jig(), lift, k);
      // the smoke trail: puffs from under the big flame stay where they were made (in the world) and melt away;
      // thinner and thinner up in space
      if(t - lastPuff > 70 && cam < 2000*u){ lastPuff = t;
        const sy = Rb + (padY + noz.w*sv*2.2 - Rb)*k - lift - cam, w = rw*k*(.28 + Math.random()*.16);
        const pf = rocketPuff(back, T.smoke[Math.random() < .5 ? 1 : 3], c0 + (Math.random() - .5)*rw*.12*k, sy, w, Math.random() < .5, false);
        pf.animate([{transform:'scale(.5)', opacity:.95}, {transform:`translate(${((Math.random() - .5)*rw*.2).toFixed(1)}px,${(rh*.06).toFixed(1)}px) scale(1.7)`, opacity:0}],
          {duration:1500, easing:'ease-out', fill:'forwards'}).onfinish = () => pf.remove();
      }
      if(t >= tOut){ gone = true; fl.el.style.display = 'none'; }   // above the top of the screen: it stays there
    }
    roar(t < tS ? .5 : .5*(1 - p2) + .02, t < tS ? .3 : .3*(1 - p2) + .01);
  })) return;
  // 4. the stars, the planet; then the camera comes quickly back down. The pad rises from below, and on it there is
  // a new rocket (the stage rides with the pad), the lamps are out again
  back.innerHTML = front.innerHTML = ''; fl.el.remove(); stopLoops(); bgLampsOff();
  place(0, -R, 1);
  await sleep(500); if(tok !== actTok) return;
  sndWhoosh();
  const R0 = R;
  if(!await glide(tok, 2100, R0, 0, t=>t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2, x=>{ rise(x); place(0, -x, 1); })) return;
  rise(0); place(0, 0, 1);
  // 5. a little bounce on the pad: up a bit, then squashed on landing
  sfx('boing', .5, sndBoing);
  if(!await glide(tok, 520, 0, 1, t=>t, p=>{
    const up = p < .6 ? Math.sin(Math.PI*p/.6)*rh*.05 : 0, q = p < .6 ? 0 : Math.sin(Math.PI*(p - .6)/.4);
    stage.style.transform = `translate(0px,${(-up).toFixed(1)}px) scale(${(1 + .05*q).toFixed(3)},${(1 - .07*q).toFixed(3)})`;
  })) return;
  pose(0, 0, 0, 1);
  await sleep(200); if(tok !== actTok) return;
  endAct(a);                                                 // no honk for the rocket (the author's wish)
}
