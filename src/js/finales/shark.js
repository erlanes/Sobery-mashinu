// shark: a row of little cars drives in; the shark runs over them, they flatten with a crunch; a proud honk
function carSvg(col, dark){
  return `<svg viewBox="0 0 120 64" width="100%" height="100%" preserveAspectRatio="none"><path d="M6 46 Q4 30 18 28 L32 27 L44 10 Q47 6 54 6 L84 6 Q90 6 94 12 L104 27 Q116 29 116 40 L116 46 Q116 50 112 50 L10 50 Q6 50 6 46Z" fill="${col}" stroke="${dark}" stroke-width="3.5" stroke-linejoin="round"/>`
    + `<path class="gl" d="M48 26 L55 12 L70 12 L70 26Z M76 26 L76 12 L88 12 L97 26Z" fill="#bfe8ff" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/>`
    + `<rect x="104" y="33" width="9" height="6" rx="2" fill="#ffe680"/><rect x="7" y="34" width="7" height="5" rx="2" fill="#ff8a80"/>`
    + `<g stroke="#222" stroke-width="3"><circle cx="30" cy="50" r="11" fill="#333"/><circle cx="92" cy="50" r="11" fill="#333"/></g><circle cx="30" cy="50" r="4.5" fill="#ccc"/><circle cx="92" cy="50" r="4.5" fill="#ccc"/></svg>`;
}
async function actShark(){
  const a = startAct(), g = geo(), {tok} = a, k = g.k;
  const left = vx => g.c0 + (g.X(vx) - g.c0)*k, vw = g.r.width*k, sh = g.r.height*k;
  engine(.9);
  const out = g.W - left(T.view[0]) + 40, inn = -(left(T.view[0]+T.view[2]) + 40);
  if(!await glide(tok, 1300, 0, out, t=>t*t, x=>pose(x, 0, 0, k))) return;
  // 1. three little cars drive in one after another and park in a row
  const n = 3, cw = Math.min(vw*.3, g.W*.2), ch = cw*.53, gap = cw*.05, row = n*cw + (n-1)*gap, x0 = g.W*.5 - row*.42;
  const cols = [['#4aa3ff','#1d5fa8'],['#ffd21f','#a8820f'],['#5fd068','#2b7d33']], cars = [];
  for(let i=0;i<n;i++){
    const cx = x0 + i*(cw + gap) + cw/2, el = svgEl(carSvg(...cols[i]), cx - cw/2, g.gy - ch, cw, ch);
    el.style.transformOrigin = '50% 100%';
    el.animate([{transform:`translateX(${g.W + cw - (cx - cw/2)}px)`},{transform:'translateX(-3%)', offset:.85},{transform:'translateX(0)'}],{duration:900, delay:i*300, easing:'cubic-bezier(.2,.7,.3,1)', fill:'backwards'});
    setTimeout(()=>{ tone(880, 0, .09, 'square', .05); tone(880, .13, .09, 'square', .05); }, i*300 + 700);
    cars.push({el, cx, s:1, hit:0});
  }
  await sleep(900 + (n-1)*300 + 500); if(tok !== actTok) return;
  // 2. run over them: the wheels climb onto the roofs, every wheel that rolls over a car squashes it more
  const prof = (c, x)=>{ const u = Math.abs(x - c.cx)/(cw/2); return u >= 1 ? 0 : ch*.92*c.s*Math.min(1, (1 - u)*3.2); };
  const h = x => Math.max(0, ...cars.map(c => prof(c, x)));
  const crush = (c, to)=>{
    const from = c.s, t0 = performance.now();
    (function f(now){ const p = clamp((now - t0)/140, 0, 1); c.s = from + (to - from)*p;
      c.el.style.transform = `scale(${1 + (1 - c.s)*.18},${c.s})`; if(p < 1 && tok === actTok) requestAnimationFrame(f); })(t0);
    noise(0, .25, .35, 600, .8); tone(140, 0, .18, 'sine', .3, 50); noise(.03, .12, .2, 3200, 2);
    if(c.hit === 1){   // the windows break: little glass bits fly
      c.el.querySelectorAll('.gl').forEach(e=>e.setAttribute('fill', '#7d9db0'));
      for(let j=0;j<7;j++){ const d = document.createElement('div'); d.className = 'fxo'; const z = Math.max(4, cw*.05);
        Object.assign(d.style, {left:(c.cx + (Math.random()-.5)*cw*.4)+'px', top:(g.gy - ch*.7)+'px', width:z+'px', height:z+'px', background:'#bfe8ff', border:'1.5px solid #5a8fb0', transform:'rotate(45deg)'});
        fxl.appendChild(d); const dx = (Math.random()-.5)*cw*1.4, up = ch*(.8 + Math.random()*1.2);
        d.animate([{transform:'translate(0,0) rotate(45deg)', opacity:1},{transform:`translate(${dx*.5}px,${-up}px) rotate(200deg)`, offset:.4},{transform:`translate(${dx}px,${ch*.7}px) rotate(400deg)`, opacity:0}],{duration:800, easing:'ease-out', fill:'forwards'});
        tone(2400 + Math.random()*1600, j*.03, .05, 'triangle', .04); }
    }
  };
  const xf = x => left(g.frontX) + x, xr = x => left(g.rearX) + x;
  engine(1, 3.2); let lastX = inn;
  if(!await glide(tok, 3600, inn, out, t=> t*(.75 + .25*t), x=>{
    for(const c of cars){
      if(c.hit === 0 && xf(lastX) < c.cx && xf(x) >= c.cx){ c.hit = 1; crush(c, .55); }
      else if(c.hit === 1 && xr(lastX) < c.cx && xr(x) >= c.cx){ c.hit = 2; crush(c, .28); }
    }
    lastX = x; const [l, an] = rideOn(g, k, h, x); pose(x, l, an, k);
  })) return;
  // 3. it comes back and parks right on top of the flat cars, honks proudly with a little hop
  await sleep(300); if(tok !== actTok) return;
  engine(.7, 1.4);
  if(!await glide(tok, 1700, inn, 0, t=>1-Math.pow(1-t,3), x=>{ const [l, an] = rideOn(g, k, h, x); pose(x, l, an, k); })) return;
  const [l0, an0] = rideOn(g, k, h, 0); sndHonk();
  if(!await glide(tok, 800, 0, 1, t=>t, v=>pose(0, l0 + Math.abs(Math.sin(v*Math.PI*2))*sh*.08, an0 - 4*Math.sin(v*Math.PI*2), k))) return;
  await sleep(500); if(tok !== actTok) return;
  // the flat cars are tidied away and the shark settles back onto the sand
  cars.forEach(c=>c.el.animate([{opacity:1},{opacity:0}],{duration:450, fill:'forwards'}));
  if(!await glide(tok, 450, 1, 0, t=>t, v=>pose(0, l0*v, an0*v, k))) return;
  sndHop(); endAct(a);
}

// shark: a pond opens in the sand; the shark dives in with a splash, swims with only its fin above the water
// and leaps out in an arc like a dolphin, then comes back to its place
function splash(x, y, sz, n=14, kind='splashBig'){
  const s = svgEl(`<svg viewBox="0 0 100 60" width="100%" height="100%"><path d="M8 60 Q14 30 22 44 Q26 10 38 36 Q44 0 52 34 Q60 4 66 38 Q76 12 80 44 Q88 28 92 60Z" fill="#e8f7ff" stroke="#5aa9e6" stroke-width="3" stroke-linejoin="round"/></svg>`, x - sz/2, y - sz*.6, sz, sz*.6, fxf);
  s.style.transformOrigin = '50% 100%';
  s.animate([{transform:'scale(.2,.1)', opacity:1},{transform:'scale(1,1)', opacity:1, offset:.35},{transform:'scale(1.2,.2)', opacity:0}],{duration:800, easing:'ease-out', fill:'forwards'});
  for(let i=0;i<n;i++){ const d = document.createElement('div'); d.className = 'fxo'; const z = Math.max(5, sz*(.05 + Math.random()*.05));
    Object.assign(d.style, {left:(x - z/2)+'px', top:(y - z)+'px', width:z+'px', height:z*1.3+'px', borderRadius:'50% 50% 50% 50% / 60% 60% 40% 40%', background:'#8fd3ff', border:'2px solid #2f6fa8'}); fxf.appendChild(d);
    const dx = (Math.random()-.5)*sz*1.6, up = sz*(.4 + Math.random()*.7);
    d.animate([{transform:'translate(0,0)', opacity:1},{transform:`translate(${dx*.5}px,${-up}px)`, offset:.45},{transform:`translate(${dx}px,${sz*.1}px)`, opacity:0}],{duration:850 + Math.random()*250, easing:'ease-out', fill:'forwards'}); }
  sfx(kind, .9, ()=>{ noise(0, .45, .4, 500, .7); noise(.04, .35, .25, 1600, 1); tone(300, .02, .2, 'sine', .15, 90); });
}
async function actSharkDive(){
  const a = startAct();
  { const g0 = geo(), th0 = topEl.clientHeight; camZoom(clamp(th0 / ((th0 - g0.gy) + g0.r.height*1.9), .45, camK), 900); }   // room for the leap
  const g = geo(), {tok} = a, k = g.k, yTop = topEl.clientHeight*(1 - 1/camK);
  const left = vx => g.c0 + (g.X(vx) - g.c0)*k, vw = g.r.width*k, sh = g.r.height*k;
  engine(.9);
  const out = g.W - left(T.view[0]) + 40, inn = -(left(T.view[0]+T.view[2]) + 40);
  if(!await glide(tok, 1300, 0, out, t=>t*t, x=>pose(x, 0, 0, k))) return;
  topEl.style.overflow = 'hidden';   // what sinks below the pond stays hidden
  // 1. the pond: the far water surface behind the shark, the near water in front of it
  const pw = Math.max(vw*1.4, clamp(vw*1.7, g.W*.5, g.W*.85)), pR = Math.min(g.W*.5 + pw/2, g.W - vw*.62), pL = pR - pw, ys = g.gy - sh*.06, bot = fxl.offsetHeight + 4;
  const back = svgEl(`<svg viewBox="0 0 100 20" width="100%" height="100%" preserveAspectRatio="none"><ellipse cx="50" cy="10" rx="50" ry="10" fill="#c99a5b"/><ellipse cx="50" cy="11" rx="47" ry="8.5" fill="#2f86d1"/></svg>`, pL - pw*.02, ys - sh*.13, pw*1.04, sh*.26);
  const front = svgEl(`<svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none"><defs><linearGradient id="pw${tok}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb0f0" stop-opacity=".93"/><stop offset="1" stop-color="#1d5fa8" stop-opacity=".97"/></linearGradient></defs><rect x="1" y="0" width="98" height="100" fill="url(#pw${tok})"/><path d="M1 0 H99" stroke="#d8f1ff" stroke-width="4" vector-effect="non-scaling-stroke"/><path d="M0 0 V100 M100 0 V100" stroke="#c99a5b" stroke-width="6" vector-effect="non-scaling-stroke"/></svg>`, pL, ys, pw, bot - ys, fxf);
  for(const el of [back, front]) el.style.transformOrigin = '50% 0';
  for(const el of [back, front]) el.animate([{transform:'scaleX(0)'},{transform:'scaleX(1.04)', offset:.75},{transform:'scaleX(1)'}],{duration:550, easing:'ease-out'});
  noise(0, .5, .2, 800, .6);
  await sleep(700); if(tok !== actTok) return;
  // 2. run up and dive in nose first
  const Ls = -(ys - g.Y(98)) - (g.gy - g.gy), cS = pL + vw*.56, cE = pR - vw*.56, cT = pL - vw*.12;   // lift under water: only the fin is out
  const xT = cT - g.c0, xS = cS - g.c0, xE = cE - g.c0;
  engine(1, 2.2);
  if(!await glide(tok, Math.max(500, (xT - inn)/((g.W + vw)/2.2)*1000), inn, xT, t=>t, x=>pose(x, 0, 0, k))) return;
  const hJ = sh*.45, slope = (p, A, B, D)=>{ const dl = 4*D*(1 - 2*p) + (B - A), dx = 1; return dl; };
  let splashed = false; sndHop();
  if(!await glide(tok, 900, 0, 1, t=>t, (_, p)=>{
    const x = xT + (xS - xT)*p, l = Ls*p*p + 4*hJ*p*(1-p), dl = Ls*2*p + 4*hJ*(1 - 2*p);
    const an = clamp(-Math.atan2(dl, (xS - xT))*57.2958*1.2, -30, 60);
    pose(x, l, an, k);
    if(!splashed && p > .55 && l < sh*.15){ splashed = true; splash(left(T.view[0]+T.view[2]*.75) + x, ys, vw*.6, 16); if(actSpin) actSpin(); actSpin = null; }
  })) return;
  // 3. swim: just the fin cuts through the water, with ripples behind it
  const finX = x => left(376) + x; let lastR = 0;
  if(!await glide(tok, 2600, xS, xE, ease, (x, p)=>{
    const bob = Math.sin(p*Math.PI*6)*sh*.015, an = 60*Math.pow(1 - Math.min(1, p*5), 2) + Math.sin(p*Math.PI*4)*2;
    pose(x, Ls + bob + (p < .2 ? Ls*.25*Math.sin(p/.2*Math.PI) : 0), an, k);
    const now = performance.now();
    if(now - lastR > 230 && p > .1 && p < .95){ lastR = now;
      const rx = finX(x) - vw*.08, r = svgEl(`<svg viewBox="0 0 100 20" width="100%" height="100%" preserveAspectRatio="none"><ellipse cx="50" cy="10" rx="47" ry="7" fill="none" stroke="#e8f7ff" stroke-width="5"/></svg>`, rx - sh*.15, ys - sh*.03, sh*.3, sh*.06, fxf);
      r.animate([{transform:'scale(.3)', opacity:.9},{transform:'scale(1.8)', opacity:0}],{duration:900, easing:'ease-out', fill:'forwards'});
      if(Math.random() < .5) tone(500 + Math.random()*300, 0, .06, 'sine', .04, 900);
    }
  })) return;
  // 4. leap out in a high arc like a dolphin, dripping, and land past the pond
  const cL = pR + vw*.5, xL = cL - g.c0, hX = clamp(g.gy - yTop - sh*1.25, sh*.5, sh*.95);
  splash(finX(xE), ys, vw*.55, 14); sndBoing();
  let drip = 0; actSpin = spinWhile(stage, a.svg, T);
  if(!await glide(tok, 1150, 0, 1, t=>t, (_, p)=>{
    const x = xE + (xL - xE)*p, l = Ls*(1-p) + 4*hX*p*(1-p), dl = -Ls + 4*hX*(1 - 2*p);
    const an = clamp(-Math.atan2(dl, (xL - xE))*57.2958, -55, 45);
    pose(x, Math.max(l, Ls), an, k);
    if(p > .15 && ++drip % 4 === 0){ const d = document.createElement('div'); d.className = 'fxo'; const z = Math.max(5, sh*.03);
      Object.assign(d.style, {left:(g.c0 + x + (Math.random()-.5)*vw*.6)+'px', top:(g.gy - l - sh*.3)+'px', width:z+'px', height:z*1.3+'px', borderRadius:'50% 50% 50% 50% / 60% 60% 40% 40%', background:'#8fd3ff', border:'2px solid #2f6fa8'}); fxl.appendChild(d);
      d.animate([{transform:'translateY(0)', opacity:1},{transform:`translateY(${sh*.9}px)`, opacity:0}],{duration:600, easing:'ease-in', fill:'forwards'}); }
  })) return;
  sndThud();
  if(!await glide(tok, 350, 0, 1, t=>t, (_, p)=>pose(xL + vw*.04*p, Math.sin(p*Math.PI)*sh*.06, 0, k))) return;
  engine(.9);
  if(!await glide(tok, 1100, xL + vw*.04, Math.max(out, xL + vw*.04 + 10), t=>t*t, x=>pose(x, 0, 0, k))) return;
  // 5. the pond closes, the shark comes back to its place
  for(const el of [back, front]) el.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:400, fill:'forwards'});
  await sleep(450); if(tok !== actTok) return; fxl.innerHTML = ''; fxf.innerHTML = ''; topEl.style.overflow = '';
  engine(.6, 1.2);
  if(!await glide(tok, 1500, inn, 0, t=>1-Math.pow(1-t,3), x=>pose(x, 0, 0, k))) return;
  sndHonk(); endAct(a);
}

// shark: leaps from the beach far out into the sea of the picture (getting smaller, it is far away), dives with a splash,
// swims with only its fin out, jumps out and comes flying back onto the beach
async function actSharkSea(){
  const a = startAct();
  { const g0 = geo(), th0 = topEl.clientHeight; camZoom(clamp(th0 / ((th0 - g0.gy) + g0.r.height*1.5), .55, camK), 900); }   // a little room for the jumps
  const g = geo(), {tok} = a, k = g.k;
  const left = vx => g.c0 + (g.X(vx) - g.c0)*k, vw = g.r.width*k, sh = g.r.height*k;
  engine(.9);
  const out = g.W - left(T.view[0]) + 40, inn = -(left(T.view[0]+T.view[2]) + 40);
  if(!await glide(tok, 1300, 0, out, t=>t*t, x=>pose(x, 0, 0, k))) return;
  const bgm = bgMap(), ySea = bgm.y(505), Ds = g.gy - ySea, kd = .45;   // the water line out at sea; how small the shark is out there
  const x1 = g.W*.22 - g.c0, x2 = g.W*.42 - g.c0, x3 = g.W*.68 - g.c0, x4 = Math.min(g.W*.62, g.W - vw*.55) - g.c0;
  // 1. run up along the beach and leap far out, nose down at the end
  engine(1, 2.4);
  if(!await glide(tok, Math.max(500, (x1 - inn)/((g.W + vw)/2.2)*1000), inn, x1, t=>t, x=>pose(x, 0, 0, k))) return;
  sndWhoosh();
  const hJ = sh*.2;
  if(!await glide(tok, 1150, 0, 1, t=>t, (_, p)=>{
    const l = Ds*p + 4*hJ*p*(1-p), sk = k*(1 + (kd - 1)*p), dl = Ds + 4*hJ*(1 - 2*p);
    pose(x1 + (x2 - x1)*p, l, clamp(-Math.atan2(dl*.6, (x2 - x1)*.6 + 1)*57.3*.9, -35, 55) * (p < .1 ? p*10 : 1), sk);
  })) return;
  // 2. splash! only the fin stays above the water
  if(actSpin) actSpin(); actSpin = null; a.bob.cancel();
  stage.animate([{opacity:1},{opacity:0}],{duration:120, fill:'forwards'});
  const sz = vw*kd*1.4, sw = (sx, kind) => { splash(sx, ySea, sz, 14, kind); };
  sw(g.c0 + x2 + vw*kd*.25);
  const fb = T.slots.fin.bbox, fw = fb[2]*g.s*kd*k*1.25, fh = fb[3]*g.s*kd*k*1.25*.8;
  const fin = svgEl(`<div style="width:100%;height:100%;overflow:hidden"><img src="${T.slots.fin.png}" style="width:100%;height:${fh/.8}px;display:block" draggable="false"></div>`, 0, ySea - fh, fw, fh);
  const finAt = (cx, bob) => { fin.style.transform = `translate(${cx - fw/2}px,${bob}px)`; };
  finAt(g.c0 + x2, fh); fin.animate([{opacity:0},{opacity:1}],{duration:250, delay:250, fill:'backwards'});
  await sleep(450); if(tok !== actTok) return;
  let lastR = 0;
  if(!await glide(tok, 2600, g.c0 + x2, g.c0 + x3, ease, (cx, p)=>{
    const rise = p < .12 ? fh*(1 - p/.12) : p > .9 ? fh*(p - .9)/.1*.6 : 0;
    finAt(cx, rise + Math.sin(p*Math.PI*6)*fh*.06);
    const now = performance.now();
    if(now - lastR > 230 && p > .1 && p < .9){ lastR = now;
      const r = svgEl(`<svg viewBox="0 0 100 20" width="100%" height="100%" preserveAspectRatio="none"><ellipse cx="50" cy="10" rx="47" ry="7" fill="none" stroke="#e8f7ff" stroke-width="5"/></svg>`, cx - fw*.9, ySea - fh*.12, fw*1.2, fh*.25);
      r.animate([{transform:'scale(.3)', opacity:.9},{transform:'scale(1.8)', opacity:0}],{duration:900, easing:'ease-out', fill:'forwards'});
      if(Math.random() < .22) sfx('splashSmall', .35, ()=>tone(500 + Math.random()*300, 0, .06, 'sine', .04, 900)); }
  })) return;
  // 3. out of the water with a splash, and a big jump back towards us onto the beach, dripping
  fin.remove(); sw(g.c0 + x3, 'splashOut'); sndWhoosh();
  stage.getAnimations().forEach(x=>x.cancel()); stage.style.opacity = '';
  actSpin = spinWhile(stage, a.svg, T);
  const hX = sh*.3; let drip = 0;
  if(!await glide(tok, 1300, 0, 1, t=>t, (_, p)=>{
    const l = Ds*(1 - p) + 4*hX*p*(1-p) - (p < .1 ? sh*kd*(1 - p*10) : 0), sk = k*(kd + (1 - kd)*p), dl = -Ds + 4*hX*(1 - 2*p);
    pose(x3 + (x4 - x3)*p, l, clamp(-Math.atan2(dl, (x4 - x3) + 1)*57.3*.7, -50, 30) * (p > .85 ? (1 - p)/.15 : 1), sk);
    if(p > .1 && p < .8 && ++drip % 4 === 0){ const d = document.createElement('div'); d.className = 'fxo'; const z = Math.max(4, sh*sk*.03);
      Object.assign(d.style, {left:(g.c0 + x3 + (x4 - x3)*p + (Math.random()-.5)*vw*sk*.6)+'px', top:(g.gy - l - sh*sk*.3)+'px', width:z+'px', height:z*1.3+'px', borderRadius:'50% 50% 50% 50% / 60% 60% 40% 40%', background:'#8fd3ff', border:'2px solid #2f6fa8'}); fxl.appendChild(d);
      d.animate([{transform:'translateY(0)', opacity:1},{transform:`translateY(${sh*.6}px)`, opacity:0}],{duration:600, easing:'ease-in', fill:'forwards'}); }
  })) return;
  sndThud();
  if(!await glide(tok, 350, 0, 1, t=>t, (_, p)=>pose(x4 + vw*.03*p, Math.sin(p*Math.PI)*sh*.06, 0, k))) return;
  engine(.9);
  if(!await glide(tok, 1100, x4 + vw*.03, Math.max(out, x4 + 10), t=>t*t, x=>pose(x, 0, 0, k))) return;
  fxl.innerHTML = ''; await sleep(200); if(tok !== actTok) return;
  engine(.6, 1.2);
  if(!await glide(tok, 1500, inn, 0, t=>1-Math.pow(1-t,3), x=>pose(x, 0, 0, k))) return;
  sndHonk(); endAct(a);
}

