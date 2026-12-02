// roller: heaps of asphalt drop in front, the roller flattens them into a smooth road, drives off and comes back to a clean place
async function actRoller(){
  const a = startAct(), g = geo(), {tok} = a, k = g.k;
  const wx = vx => g.c0 + (g.X(vx) - g.c0) * k;            // x of a point of the machine (scaled), before moving
  const drum = T.slots.drum.bbox, dC = drum[0] + drum[2]/2, dF = drum[0] + drum[2];
  // 1. back up (beep-beep) and get a bit smaller on small screens
  const back = -Math.min(g.r.width * .35, g.W * .3);
  sfx('reverse', .8, ()=>{ for(let i=0;i<3;i++) sndBeep(i*.35); });
  if(!await glide(tok, 1000, 0, back, ease, (x,p)=>pose(x, 0, 0, 1 + (k-1)*p))) return;
  // 2. heaps fall in front of the drum. They, the new road and a band of ground live in one «world» layer that slides
  //    left while the camera follows the roller (the background picture slides slower behind it)
  const start = wx(dF) + back + g.r.width*k*.04, room = g.W - start, n = 3;
  const gap = Math.max(g.r.width*k*.24, room / n), hw = Math.min(g.r.width*k*.22, gap*.8), hh = hw*.5;
  const bgm = bgMap(), rT = bgm.y(623.5), sh = bgm.y(800) - rT, sL = Math.min(start + gap*.5 - hw*.6, bgm.x(560));
  // the camera: it starts to follow when the roller's nose nears the right edge, keeps it there, then lets it drive off
  const nose = wx(T.view[0] + T.view[2]), out = g.W - wx(T.view[0]) + 40;
  const P = g.W * .7, R = g.W * .1, xa = Math.max(back, g.W*.85 - R - nose);
  const panOf = xw => { const u = xw - xa;   // smooth start (R), follow at the roller's speed, smooth stop at P
    return u <= 0 ? 0 : u < 2*R ? u*u/(4*R) : u < P ? u - R : u < P + 2*R ? P - R + (u-P) - (u-P)*(u-P)/(4*R) : P; };
  const roadEnd = g.W + P + 50, panMax = roadEnd + 30, wR = panMax + g.W + 40;   // where the road ends, how far the camera goes
  const bs = bgm.x(1) - bgm.x(0), u = x => (x - bgm.x(0)) / bs;                    // background units <-> layer pixels
  const par = clamp((1800 - g.W/(2*bs) - 4) * bs / panMax, 0, .5);                // the background never shows its right end
  const world = svgEl('', 0, 0, g.W, g.gy*2), at = pan => { world.style.transform = `translateX(${-pan}px)`; bgPan(pan*par/bs); };
  world.style.willChange = 'transform';
  { // the ground band: at first exactly the picture under it (so it can come and go unseen), further right plain sand
    const u0 = u(sL), u1 = u(wR), uv = u(g.W) + 2, gy = bgm.y(612), bh = bgm.y(800) - gy, src = document.querySelector('#bg svg');
    svgEl(`<svg viewBox="${u0} 612 ${u1-u0} 188" width="100%" height="100%" preserveAspectRatio="none" style="overflow:hidden">
      <defs><clipPath id="rlNear"><rect x="-1200" y="0" width="${uv+1200}" height="800"/></clipPath>
      <pattern id="rlDots" patternUnits="userSpaceOnUse" x="${uv}" y="0" width="560" height="800" fill="#c9a979"><circle cx="60" cy="680" r="6"/><circle cx="180" cy="740" r="5"/><circle cx="310" cy="700" r="7"/><circle cx="420" cy="760" r="5"/><circle cx="500" cy="775" r="4"/></pattern></defs>
      <g clip-path="url(#rlNear)">${src ? src.innerHTML : ''}</g>
      <rect x="${uv}" y="612" width="${u1-uv+10}" height="188" fill="#e3c79a"/><rect x="${uv}" y="612" width="${u1-uv+10}" height="188" fill="url(#rlDots)"/>
      <rect x="${uv}" y="612" width="${u1-uv+10}" height="12" fill="#8bc65a"/></svg>`, sL, gy, wR - sL, bh, world);
  }
  const heaps = [];
  for(let i=0;i<n;i++){
    const cx = start + gap*(i+.5);
    const h = svgEl(`<svg viewBox="0 0 100 50" width="100%" height="100%" preserveAspectRatio="none"><path d="M2 50 Q14 8 50 4 Q86 8 98 50 Z" fill="#4a4f55" stroke="#2b2f33" stroke-width="3"/><g fill="#6b7178"><circle cx="30" cy="30" r="4"/><circle cx="55" cy="20" r="5"/><circle cx="70" cy="36" r="4"/><circle cx="45" cy="40" r="3"/><circle cx="20" cy="42" r="3"/></g><path d="M30 14 Q45 8 60 10" stroke="#8a9097" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`, cx - hw/2, g.gy - hh, hw, hh, world);
    h.style.transformOrigin = '50% 100%';
    h.animate([{transform:`translateY(${-g.gy-hh}px)`},{transform:'translateY(0)',offset:.7},{transform:'translateY(0) scale(1.15,.8)',offset:.85},{transform:'translateY(0)'}],{duration:650, delay:i*260, easing:'ease-in', fill:'backwards'});
    setTimeout(()=>sfx('pile', .8, sndThud), 450 + i*260);
    heaps.push({el:h, cx});
  }
  await sleep(650 + n*260); if(tok !== actTok) return;
  // 3. roll over the heaps: they flatten into fresh asphalt behind the drum, the same road as in the picture
  //    (it goes on from where the painted road ends, over the whole width of the ground band); the camera follows
  const road = svgEl('<div class="asph"></div>', sL, rT, 0, sh, world);
  const v = (out - back) / 3600, xEnd = out + P;   // the old speed, now over a longer way
  engine(.9); const purr = sfxLoop('idle', .45); let crunchAt = 0;
  if(!await glide(tok, (xEnd - back) / v, back, xEnd, t=>t, (xw, p)=>{
    const pan = panOf(xw), d = wx(dC) + xw, ms = p * (xEnd - back) / v;
    pose(xw - pan, 0, 0, k); at(pan);
    if(ms >= crunchAt && d - pan < g.W){ sfx('crunch', crunchAt ? .8 : .9); crunchAt += 2800; }   // crunch while it paves on screen
    road.style.width = Math.max(0, Math.min(d, roadEnd) - sL) + 'px';
    heaps.forEach(hp=>{ const q = clamp((d - (hp.cx - hw*.55)) / (hw*1.1), 0, 1); hp.el.style.transform = `scaleY(${(1-q).toFixed(3)})`; if(q>=1) hp.el.style.opacity = 0; });
  })) return;
  purr();
  // 4. the roller is gone; the camera rides on along the new road until it floats out of the picture on the left
  if(!await glide(tok, 2600, P, panMax, ease, pan=>at(pan))) return;
  road.remove();
  // back to the start: a clean place as in the picture, and the roller comes back
  await sleep(250); if(tok !== actTok) return;
  if(!await glide(tok, 1200, panMax, 0, ease, pan=>at(pan))) return;
  bgPan(0); fxl.innerHTML = ''; engine(.6, 1.2);
  if(!await glide(tok, 1600, -(wx(T.view[0]+T.view[2]) + 40), 0, t=>1-Math.pow(1-t,3), (x,p)=>pose(x, 0, 0, k + (1-k)*p))) return;
  sndHonk(); endAct(a);
}

