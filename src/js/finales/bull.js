// bull: rides up a half-arch, flies off the lip, turns a backflip over itself and crashes; the parts go back and it is whole again
async function actBull(){
  const a = startAct();
  { // the flip needs sky: pull the camera back so that ramp + jump + the turning bull fit above the ground
    const g0 = geo(), sh0 = g0.r.height, th0 = topEl.clientHeight;
    camZoom(clamp(th0 / ((th0 - g0.gy) + sh0*3.4), .34, camK), 900); }
  const g = geo(), {tok} = a, k = g.k;
  const left = vx => g.c0 + (g.X(vx) - g.c0)*k, vw = g.r.width*k;
  engine(.9);
  const out = g.W - left(T.view[0]) + 40, inn = -(left(T.view[0]+T.view[2]) + 40);
  if(!await glide(tok, 1300, 0, out, t=>t*t, (x,p)=>pose(x, 0, 0, 1+(k-1)*p))) return;
  const sh = g.r.height*k, yTop = topEl.clientHeight*(1 - 1/camK);   // the highest point still on screen (the camera may be pulled back)
  const th = 64*Math.PI/180, H = sh*.7;
  const R = H/(1 - Math.cos(th)), L = R*Math.sin(th);
  const x2 = Math.max(g.W*.24, L*.5), rp = makeArc(g, x2 - L, H, th, Math.max(14, vw*.05)); sndThud();
  await sleep(600); if(tok !== actTok) return;
  engine(1, 2.6);
  // 1. ride in and up the arc until the back wheel is on the lip: then the bull points along the lip, steeply up
  const rw = left(g.rearX), xEnd = x2 - rw, dur = 1900;
  let st = null;
  if(!await glide(tok, dur, inn, xEnd, t=>t*(.6 + .4*t), x=>{ const [l, an] = rideOn(g, k, rp.h, x); pose(x, l, an, k); st = [x, l, an]; })) return;
  // 2. flight: the middle of the bull flies a parabola, the bull turns at a steady speed (as a real jump does)
  const [x, l, an0] = st, hc = sh*.45, r0 = an0*Math.PI/180;
  const cmx0 = g.c0 + x + hc*Math.sin(r0), cmy0 = l + hc*Math.cos(r0);         // the middle, at take-off (height above the ground)
  const room = clamp(g.gy - yTop - sh*1.15 - cmy0, sh*.6, sh*2), tUp = .82, grav = 2*room/(tUp*tUp), vy = grav*tUp;
  const yHit = sh*.42, tAir = (vy + Math.sqrt(vy*vy + 2*grav*(cmy0 - yHit)))/grav;  // it hits the ground on its back
  const landX = Math.max(rp.x3 + sh*1.1, Math.min(g.W - sh*1.6, g.W*.6));
  const vx = clamp((landX - cmx0)/tAir, vy/Math.tan(th + .3), vy/Math.tan(th - .35));
  const aEnd = -360 - 165, om = (aEnd - an0)/tAir;                           // a whole backflip and a bit more: it comes down on its roof
  const t0 = performance.now(); sndWhoosh();
  let cmx = cmx0, cmy = cmy0, ang = an0;
  const ok = await new Promise(res=>{
    (function f(now){ if(tok !== actTok) return res(false);
      const t = Math.min(tAir, (now - t0)/1000);
      cmx = cmx0 + vx*t; cmy = cmy0 + vy*t - grav*t*t/2; ang = an0 + om*t; const r = ang*Math.PI/180;
      pose(cmx - hc*Math.sin(r) - g.c0, cmy - hc*Math.cos(r), ang, k);
      if(t >= tAir) return res(true); requestAnimationFrame(f); })(t0); });
  if(!ok) return;
  // 3. CRASH: the bull squashes against the ground, the screen shakes, dust, and it bursts into its parts
  const vyHit = vy - grav*tAir;   // negative: falling
  sfx('crash', 1, sndCrash); setTimeout(()=>sfx('jingle', .8), 180); if(actSpin) actSpin(); actSpin = null; a.bob.cancel();
  const txHit = stage._tx, liftHit = cmy - hc*Math.cos(ang*Math.PI/180);
  stage.animate([{transform:`translate(${txHit}px,${-liftHit}px) rotate(${ang}deg) scale(${k})`},{transform:`translate(${txHit}px,${-liftHit + sh*.06}px) rotate(${ang}deg) scale(${k*1.08},${k*.82})`}],{duration:90, fill:'forwards'});
  cam.animate([0,1,2,3,4,5,6].map(i=>{ const m = (1 - i/6)*Math.max(5, sh*.05); return {transform:`translate(${i%2 ? m : -m}px,${(i%3 - 1)*m*.7}px) scale(${camK})`}; }),{duration:420});
  await sleep(90); if(tok !== actTok) return;
  const rr = lrect(stage), t = g.t, pieces = [], ar = ang*Math.PI/180, ca = Math.cos(ar), sa = Math.sin(ar);
  stage.getAnimations().forEach(x=>x.cancel());
  const ox = g.c0 + txHit, oy = g.r.bottom - t.top - liftHit;                     // the turning point of the machine, now
  const cmX = ox - hc*Math.sin(ar) , cmY = oy - hc*Math.cos(ar);
  stage.style.opacity = '0'; const s = g.s*k, sp = sh;
  for(const [kind, q] of T.order){
    if(kind !== 'slot') continue; const b = T.slots[q].bbox;
    const dx = (g.X(b[0] + b[2]/2) - g.c0)*k, dy = (g.Y(b[1] + b[3]/2) - (g.r.bottom - t.top))*k;   // from the turning point, before the turn
    const px = ox + dx*ca - dy*sa, py = oy + dx*sa + dy*ca, w = b[2]*s, h = b[3]*s;
    const im = new Image(); im.src = T.slots[q].png; im.className = 'fxo'; im.draggable = false;
    Object.assign(im.style, {left:(px - w/2)+'px', top:(py - h/2)+'px', width:w+'px', height:h+'px', transform:`rotate(${ang}deg)`});
    fxl.appendChild(im);
    const ux = px - cmX, uy = py - cmY, ul = Math.max(1, Math.hypot(ux, uy)), burst = sp*(.6 + Math.random()*.7);
    const wheel = /^wheel/.test(q);
    pieces.push({im, x:0, y:0, w, h, px, py, a:ang, wheel,
      vx: vx*.4 + ux/ul*burst*.9 + (Math.random()-.5)*sp*.4,
      vy: Math.min(-sp*.5, uy/ul*burst - Math.abs(vyHit)*.15 - sp*(.4 + Math.random()*.6)),
      va: wheel ? 0 : (Math.random() < .5 ? -1 : 1)*(240 + Math.random()*560)});
  }
  // small bits: bolts, splinters
  for(let i=0;i<14;i++){
    const d = document.createElement('div'); d.className = 'fxo'; const z = Math.max(4, sh*(.025 + Math.random()*.03));
    Object.assign(d.style, {left:(cmX - z/2)+'px', top:(g.gy - z)+'px', width:z+'px', height:z*(i%3 ? 1 : 2.2)+'px', background:i%4 ? '#3a3f45' : '#c98b4f', borderRadius:i%3 ? '50%' : '2px'});
    fxl.appendChild(d); const an = Math.PI*(.1 + .8*Math.random());
    pieces.push({im:d, x:0, y:0, w:z, h:z, px:cmX, py:g.gy - z/2, a:0, bit:true, vx:Math.cos(an)*sp*(1 + Math.random()*1.6)*(Math.random() < .5 ? -1 : 1), vy:-Math.sin(an)*sp*(1.5 + Math.random()*1.5), va:(Math.random()-.5)*1400});
  }
  // dust clouds where it hit
  for(let i=0;i<9;i++){
    const z = sh*(.35 + Math.random()*.35), cx = cmX + (Math.random()-.5)*sh*1.4;
    const d = svgEl(`<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="46" fill="${i%2 ? '#d8c7a4' : '#bfae8c'}"/><circle cx="38" cy="40" r="20" fill="#eadfc6" opacity=".7"/></svg>`, cx - z/2, g.gy - z*.75, z, z);
    const dx = (cx - cmX)*1.4 + (Math.random()-.5)*sh*.3;
    d.animate([{transform:'translate(0,0) scale(.2)', opacity:.95},{transform:`translate(${dx*.6}px,${-z*.25}px) scale(1.1)`, opacity:.85, offset:.3},{transform:`translate(${dx}px,${-z*.45}px) scale(1.6)`, opacity:0}],{duration:1300 + Math.random()*500, delay:i*25, easing:'ease-out', fill:'forwards'});
  }
  rp.el.animate([{transform:'scaleY(1)'},{transform:'scaleY(0)'}],{duration:500, delay:1400, fill:'forwards'});
  const G = grav*.8;
  let lastK = 0;
  const okP = await new Promise(res=>{ let last = performance.now(), t1 = last;
    (function f(now){ if(tok !== actTok) return res(false);
      const dt = Math.min(.033, (now-last)/1000); last = now;
      pieces.forEach(p=>{ p.vy += G*dt; p.x += p.vx*dt; p.y += p.vy*dt; p.a += p.va*dt;
        const ra = p.a*Math.PI/180, ext = Math.abs(p.w/2*Math.sin(ra)) + Math.abs(p.h/2*Math.cos(ra));   // how far the turned piece reaches down
        const floor = g.gy - p.py - (p.wheel ? p.h/2 : ext);
        if(p.y > floor){ p.y = floor;
          if(p.vy > sp*.5 && !p.bit && now - lastK > 140){ lastK = now; sfx('bolts', .45, sndHop); }
          p.vy = p.vy > sp*.4 ? -p.vy*(p.wheel ? .45 : .3) : 0;
          p.vx *= p.wheel ? .9 : .6; p.va = p.wheel ? p.vx/(p.w/2)*57.2958 : p.va*.5;
          if(p.vy === 0 && !p.wheel){ p.vx *= .85; p.va *= .8;
            const q = ((p.a % 180) + 180) % 180; if(!p.bit) p.va += (q < 90 ? -q : 180 - q)*3*dt*10; }   // tips over to lie flat
        }
        p.im.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.a}deg)`; });
      if(now - t1 < 2600) requestAnimationFrame(f); else res(true); })(last); });
  if(!okP) return;
  // the parts fly back to their places and the bull is whole again
  stage.style.transform = '';
  pieces.filter(p=>p.bit).forEach(p=>p.im.animate([{opacity:1},{opacity:0}],{duration:300, fill:'forwards'}));
  const t2 = lrect(fxl), sr0 = lrect(stage), s0 = sr0.width/T.view[2]; let qi = 0;
  for(const [kind, q] of T.order){
    if(kind !== 'slot') continue; const p = pieces[qi++], bq = T.slots[q].bbox, sr2 = {x:sr0.left+(bq[0]-pad-T.view[0])*s0, y:sr0.top+(bq[1]-pad-T.view[1])*s0, w:(bq[2]+2*pad)*s0, h:(bq[3]+2*pad)*s0};
    const a0 = ((p.a % 360) + 540) % 360 - 180;   // turn back the short way
    p.im.style.transform = `translate(${p.x}px,${p.y}px) rotate(${a0}deg)`; p.im.getBoundingClientRect();
    p.im.style.transition = `left .9s ${qi*.07}s cubic-bezier(.3,.7,.3,1), top .9s ${qi*.07}s cubic-bezier(.3,.7,.3,1), width .9s ${qi*.07}s, height .9s ${qi*.07}s, transform .9s ${qi*.07}s`;
    Object.assign(p.im.style, {left:(sr2.x - t2.left)+'px', top:(sr2.y - t2.top)+'px', width:sr2.w+'px', height:sr2.h+'px', transform:'none'});
    setTimeout(()=>sndSnap(), 900 + qi*70);
  }
  await sleep(1000 + qi*70); if(tok !== actTok) return;
  stage.style.opacity = ''; fxl.innerHTML = ''; sndDing(); stage.animate([{transform:'scale(1)'},{transform:'scale(1.06,.94)'},{transform:'scale(1)'}],{duration:350});
  sndHonk(); driving = false; camZoom(1, 700); scheduleHand(5000);
}

