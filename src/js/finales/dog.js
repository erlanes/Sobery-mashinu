// dog: a ball bounces into the yard; the dog turns round and pushes it with its nose to the doghouse,
// the ball bounces off the doghouse, flies back over the dog, and the dog turns round and chases it
async function actDog(){
  const a = startAct(), g = geo(), {tok} = a, k = g.k;
  const wx = vx => g.c0 + (g.X(vx) - g.c0)*k, vw = g.r.width*k, vh = g.r.height*k;
  const out = g.W - wx(T.view[0]) + 40, inn = -(wx(T.view[0]+T.view[2]) + 40);
  const yTop = topEl.clientHeight*(1 - 1/camK), spd = (g.W + vw) / 2600 * 1000;   // px per second
  engine(.9);
  if(!await glide(tok, 1300, 0, out, t=>t*t, x=>pose(x, 0, 0, k))) return;
  // the ball: x is its middle, y its height above the ground, a its turn
  const r = Math.max(14, vh*.15), bgm = bgMap();
  const wall = Math.max(r*.5, bgm.x(322));                                           // the doghouse's right wall (or the screen edge)
  const el = svgEl(`<svg viewBox="-50 -50 100 100" width="100%" height="100%"><circle r="47" fill="#e8322f" stroke="#7a1414" stroke-width="5"/><path d="M-47 0 A47 47 0 0 0 47 0 A47 16 0 0 1 -47 0Z" fill="#ffd21f"/><path d="M-12 -47 A47 47 0 0 1 12 -47 A16 47 0 0 1 12 47 A47 47 0 0 1 -12 47 A16 47 0 0 1 -12 -47Z" fill="#fff" opacity=".9"/><circle r="47" fill="none" stroke="#7a1414" stroke-width="5"/><ellipse cx="-18" cy="-24" rx="11" ry="7" fill="#fff" opacity=".55" transform="rotate(-35 -18 -24)"/></svg>`, 0, g.gy - 2*r, 2*r, 2*r);
  const B = {x:g.W*.74, y:0, a:0, sq:0};
  const drawB = ()=>{ const sy = 1 - B.sq, sx = 1 + B.sq*.8;
    el.style.transform = `translate(${B.x - r}px,${-B.y + r*(1-sy)}px) scale(${sx},${sy}) rotate(${B.a}deg)`; };
  const roll = dx => { B.x += dx; B.a += dx / r * 57.2958; };
  const run = (dur, f) => new Promise(res=>{ const t0 = performance.now(); let last = t0;
    (function fr(now){ if(tok !== actTok) return res(false); const dt = Math.min(.04, (now - last)/1000), t = (now - t0)/1000; last = now;
      const stop = f(t, dt); drawB(); if(stop || t*1000 >= dur) return res(true); requestAnimationFrame(fr); })(t0); });
  // 1. it drops in from the sky and bounces: boing, boing, boing
  {
    let vy = 0, n = 0; const grav = vh*6; B.y = g.gy - yTop + 2*r; drawB();
    if(!await run(2600, (t, dt)=>{
      vy -= grav*dt; B.y += vy*dt; B.sq = Math.max(0, B.sq - dt*4);
      if(B.y <= 0){ B.y = 0; if(Math.abs(vy) < vh*1.2){ vy = 0; return t > .2 && B.sq <= 0; } B.sq = Math.min(.28, Math.abs(vy)/(vh*30)); vy = -vy*(n ? .5 : .4); n++ < 3 ? sfx('boing', .8 - n*.15, sndBoing) : sndHop(); }
      return false; })) return;
  }
  // 2. the dog comes back facing the ball and drives up to it
  const fx = g.X(805), fxIn = 2*g.c0 - fx, leftIn = 2*g.c0 - g.X(T.view[0]+T.view[2]);   // nose and leftmost point when facing left (at tx = 0)
  const inR = g.W + 40 - leftIn, nose = tx => fxIn + tx;
  engine(.9, 2.2);
  let tx = inR; const xMeet = B.x + r - fxIn;
  if(!await glide(tok, Math.max(400, (inR - xMeet)/spd*1000), inR, xMeet, t=>t, x=>pose(tx = x, 0, 0, k, -1))) return;
  // 3. push, push, push across the yard: the ball rolls ahead, the dog catches up and nudges it again
  {
    let vb = 0, vd = spd*.6; const fr = spd*1.1;
    const ok = await run(9000, (t, dt)=>{
      tx -= vd*dt; pose(tx, 0, 0, k, -1);
      if(nose(tx) <= B.x + r && vb < vd*1.02){ vb = vd*1.45; B.sq = .12; tone(260, 0, .09, 'sine', .25, 140); }
      vb = Math.max(0, vb - fr*dt); roll(-vb*dt); B.sq = Math.max(0, B.sq - dt*2);
      if(nose(tx) > B.x + r) { /* still catching up */ } else B.x = Math.min(B.x, nose(tx) - r);
      return B.x - r <= wall; });
    if(!ok) return;
  }
  // 4. bonk! the ball bounces off the doghouse, flies high over the dog and away
  sfx('knock', .9, sndThud); B.x = wall + r; B.sq = .3; sfx('boing', .8, sndBoing); fxl.style.zIndex = 1;   // the ball flies in front of the dog
  {
    const apex = Math.max(vh*.6, Math.min(vh*1.35, g.gy - yTop - 2*r - 8)), T2 = 1.15, grav = 8*apex/(T2*T2), vy0 = grav*T2/2;
    const land = Math.max(nose(tx) + vw + r*1.5, g.W*.8), vx = (land - B.x)/T2;
    let vy = vy0, tx0 = tx, bounced = false, v2 = vx;
    if(!await run(6000, (t, dt)=>{
      // the dog brakes and looks up
      if(t < .5){ tx = tx0 - spd*.4*(t - t*t); pose(tx, 0, 6*Math.sin(Math.min(1, t*2)*Math.PI/2), k, -1); }
      else pose(tx, 0, 6*(1 - Math.min(1, (t-.5)*3)), k, -1);
      B.sq = Math.max(0, B.sq - dt*2);
      vy -= grav*dt; B.y += vy*dt; roll(v2*dt);
      if(B.y <= 0 && vy < 0){ B.y = 0; if(!bounced){ bounced = true; vy = vy0*.35; v2 = vx*.8; B.sq = .22; sfx('boing', .5, sndBoing); } else { vy = 0; } }
      return t > .9 && B.x - r > g.W + 20; })) return;
  }
  // 5. turn round: hop and flip, then chase it
  fxl.style.zIndex = ''; sfx('woof', 1); await sleep(450); if(tok !== actTok) return; sndHop();
  if(!await glide(tok, 450, -1, 1, t=>t, (f, p)=>pose(tx, vh*.18*4*p*(1-p), 0, k, Math.abs(f) < .04 ? .04*Math.sign(f||1) : f))) return;
  engine(1, 1.6);
  if(!await glide(tok, Math.max(500, (out - tx)/spd*1000*.8), tx, out, t=>t*t, x=>pose(x, 0, 0, k))) return;
  fxl.innerHTML = ''; await sleep(250); if(tok !== actTok) return;
  engine(.6, 1.2);
  if(!await glide(tok, 1500, inn, 0, t=>1-Math.pow(1-t,3), (x,p)=>pose(x, 0, 0, k))) return;
  sndHonk(); endAct(a);
}
