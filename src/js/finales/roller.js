// roller: heaps of asphalt drop in front, the roller flattens them into a smooth road, drives off and comes back to a clean place
async function actRoller(){
  const a = startAct(), g = geo(), {tok} = a, k = g.k;
  const wx = vx => g.c0 + (g.X(vx) - g.c0) * k;            // x of a point of the machine (scaled), before moving
  const drum = T.slots.drum.bbox, dC = drum[0] + drum[2]/2, dF = drum[0] + drum[2];
  // 1. back up (beep-beep) and get a bit smaller on small screens
  const back = -Math.min(g.r.width * .35, g.W * .3);
  sfx('reverse', .8, ()=>{ for(let i=0;i<3;i++) sndBeep(i*.35); });
  if(!await glide(tok, 1000, 0, back, ease, (x,p)=>pose(x, 0, 0, 1 + (k-1)*p))) return;
  // 2. heaps fall in front of the drum
  const start = wx(dF) + back + g.r.width*k*.04, room = g.W - start, n = 3;
  const gap = Math.max(g.r.width*k*.24, room / n), hw = Math.min(g.r.width*k*.22, gap*.8), hh = hw*.5;
  const heaps = [];
  for(let i=0;i<n;i++){
    const cx = start + gap*(i+.5);
    const h = svgEl(`<svg viewBox="0 0 100 50" width="100%" height="100%" preserveAspectRatio="none"><path d="M2 50 Q14 8 50 4 Q86 8 98 50 Z" fill="#4a4f55" stroke="#2b2f33" stroke-width="3"/><g fill="#6b7178"><circle cx="30" cy="30" r="4"/><circle cx="55" cy="20" r="5"/><circle cx="70" cy="36" r="4"/><circle cx="45" cy="40" r="3"/><circle cx="20" cy="42" r="3"/></g><path d="M30 14 Q45 8 60 10" stroke="#8a9097" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`, cx - hw/2, g.gy - hh, hw, hh);
    h.style.transformOrigin = '50% 100%';
    h.animate([{transform:`translateY(${-g.gy-hh}px)`},{transform:'translateY(0)',offset:.7},{transform:'translateY(0) scale(1.15,.8)',offset:.85},{transform:'translateY(0)'}],{duration:650, delay:i*260, easing:'ease-in', fill:'backwards'});
    setTimeout(()=>sfx('pile', .8, sndThud), 450 + i*260);
    heaps.push({el:h, cx});
  }
  await sleep(650 + n*260); if(tok !== actTok) return;
  // 3. roll over the heaps: they flatten into fresh asphalt behind the drum, the same road as in the picture:
  //    it goes on from where the painted road ends, over the whole width of the ground band
  const bgm = bgMap(), rT = bgm.y(621), sL = Math.min(heaps[0].cx - hw*.6, bgm.x(560)), sh = bgm.y(800) - rT;
  const road = svgEl('<div class="asph"></div>', sL, rT, 0, sh);
  engine(.9); sfx('crunch', .9); setTimeout(()=>sfx('crunch', .8), 2800); const out = g.W - wx(T.view[0]) + 40;
  if(!await glide(tok, 3600, back, out, t=>t, x=>{
    pose(x, 0, 0, k);
    const d = wx(dC) + x;
    road.style.width = Math.max(0, Math.min(d, g.W + 50) - sL) + 'px';
    heaps.forEach(hp=>{ const p = clamp((d - (hp.cx - hw*.55)) / (hw*1.1), 0, 1); hp.el.style.transform = `scaleY(${(1-p).toFixed(3)})`; if(p>=1) hp.el.style.opacity = 0; });
  })) return;
  // 4. the road stays a moment, then a clean new place; the roller comes back
  await sleep(700); if(tok !== actTok) return;
  road.animate([{opacity:1},{opacity:0}],{duration:400, fill:'forwards'});
  await sleep(400); if(tok !== actTok) return;
  fxl.innerHTML = ''; engine(.6, 1.2);
  if(!await glide(tok, 1600, -(wx(T.view[0]+T.view[2]) + 40), 0, t=>1-Math.pow(1-t,3), (x,p)=>pose(x, 0, 0, k + (1-k)*p))) return;
  sndHonk(); endAct(a);
}

