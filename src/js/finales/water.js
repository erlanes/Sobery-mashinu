// water truck: muddy spots on the road; it drives through spraying and the road is clean behind it
async function actWater(){
  const a = startAct(), g = geo(), {tok} = a, k = g.k;
  const wx = vx => g.c0 + (g.X(vx) - g.c0)*k;
  const out = g.W - wx(T.view[0]) + 40, inn = -(wx(T.view[0]+T.view[2]) + 40);
  engine(.9);
  if(!await glide(tok, 1300, 0, out, t=>t*t, (x,p)=>pose(x, 0, 0, 1+(k-1)*p))) return;
  const n = 4, muds = [], mw = Math.min(g.r.width*k*.3, g.W/(n+.5)), mh = Math.max(10, mw*.22);
  for(let i=0;i<n;i++){ const cx = g.W*(i+.75)/(n+.5);
    const m = svgEl(`<svg viewBox="0 0 100 24" width="100%" height="100%" preserveAspectRatio="none"><path d="M4 14 Q10 2 30 5 Q45 0 60 4 Q85 1 96 12 Q100 22 80 22 Q60 24 40 22 Q12 24 4 14 Z" fill="#7a5230" stroke="#553620" stroke-width="2.5"/><ellipse cx="35" cy="11" rx="8" ry="3" fill="#8f6640"/><ellipse cx="70" cy="13" rx="6" ry="2.5" fill="#8f6640"/></svg>`, cx - mw/2, g.gy - mh*.55, mw, mh);
    m.animate([{transform:'scale(0)'},{transform:'scale(1.15)',offset:.7},{transform:'scale(1)'}],{duration:350, delay:i*150, fill:'backwards'}); setTimeout(()=>tone(160, 0, .12, 'sine', .2, 90), i*150);
    muds.push({el:m, cx, done:false}); }
  await sleep(900); if(tok !== actTok) return;
  engine(1, 3);
  const nz = wx(L.spray[0][0]);
  const sp = setInterval(()=>spray(400), 300); spray(400); const jet = sfxLoop('water', .8);
  const ok = await glide(tok, 3800, inn, out, t=>t, x=>{ pose(x, 0, 0, k);
    muds.forEach(m=>{ if(!m.done && nz + x > m.cx + mw*.15){ m.done = true; tone(1200, 0, .25, 'sine', .08, 1800);
      m.el.animate([{opacity:1, filter:'brightness(1)'},{opacity:0, filter:'brightness(2.5)'}],{duration:600, fill:'forwards'});
      const sh = svgEl('<svg viewBox="0 0 40 40" width="100%" height="100%"><path d="M20 2 L24 16 L38 20 L24 24 L20 38 L16 24 L2 20 L16 16 Z" fill="#fff"/></svg>', m.cx - mh, g.gy - mh*2.4, mh*2, mh*2);
      sh.animate([{transform:'scale(0) rotate(0)',opacity:1},{transform:'scale(1) rotate(90deg)',opacity:1,offset:.5},{transform:'scale(0) rotate(180deg)',opacity:0}],{duration:900, fill:'forwards'}); } }); });
  clearInterval(sp); jet(); if(!ok) return;
  fxl.innerHTML = ''; engine(.6, 1.2);
  if(!await glide(tok, 1500, inn, 0, t=>1-Math.pow(1-t,3), (x,p)=>pose(x, 0, 0, k+(1-k)*p))) return;
  sndHonk(); endAct(a);
}

