// dump truck: lifts the body and pours out a pile of sand, then drives off and comes back
function dumpRig(){   // the dump body cut out of the finished picture, so it lifts without the picture changing
  const D = T.dump, svg = stage.querySelector('svg'), fin = svg && svg.querySelector('image.final'), b = D && D.bbox; if(!D || !fin) return null;
  const href = fin.getAttribute('href'); fin.setAttribute('href', D.base);   // the same picture with a hole where the body was
  const mk = src=>{ const g = document.createElementNS(SVGNS,'g'); g.innerHTML = `<image href="${src}" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" preserveAspectRatio="none"/>`; svg.insertBefore(g, fin); return g; };
  const under = mk(D.under), body = mk(D.body);   // back to front: the frame under the body, the body; the rest of the picture over them
  const rig = {body,
    done(){ under.remove(); body.remove(); fin.setAttribute('href', href); if(window._actRig === rig) window._actRig = null; } };
  window._actRig = rig;
  return rig;
}
const DUMP_ANG = 32;   // how far the body tips, degrees
async function actTruck(){
  const a = startAct(), {tok, svg} = a; a.bob.cancel(); if(actSpin) actSpin();
  { const D = T.dump, h = T.hinge; if(D && D.tip && h){   // room above: the tipped body's front top corner stays on screen
      const r = -DUMP_ANG*Math.PI/180, dx = D.tip[0]-h[0], dy = D.tip[1]-h[1], ty = h[1] + dx*Math.sin(r) + dy*Math.cos(r);
      const th0 = topEl.clientHeight, kz = clamp((th0 - 8) / (th0 - geo().Y(ty)), .45, 1); if(kz < camK - .005) camZoom(kz, 900); } }
  const g = geo(), k = g.k;
  const wx = vx => g.c0 + (g.X(vx) - g.c0)*k, wy = g.vy;
  const fwd = Math.min(g.r.width*k*.28, Math.max(0, g.W - wx(T.view[0]+T.view[2]) - 10));
  engine(.7, 1.2); actSpin = spinWhile(stage, svg, T);
  if(!await glide(tok, 900, 0, fwd, ease, (x,p)=>pose(x, 0, 0, 1+(k-1)*p))) return;
  // the wheels stay a layer of their own over the picture: they just stand still while the truck does
  const rig = dumpRig(); if(!rig){ endAct(a); return; }
  const body = rig.body, b = T.slots.body.bbox, [px, py] = T.hinge || [b[0]+b[2]*.06, b[1]+b[3]*.92];   // the body tips about its hinge pin on the frame
  const rotP = (x, y, d)=>{ const r = d*Math.PI/180, dx = x-px, dy = y-py; return [px + dx*Math.cos(r) - dy*Math.sin(r), py + dx*Math.sin(r) + dy*Math.cos(r)]; };
  const idle = sfxLoop('idle', .6); sfx('dumpUp', .9, ()=>tone(220, 0, 1.1, 'sawtooth', .05, 330));
  if(!await glide(tok, 1100, 0, 1, ease, v=>body.setAttribute('transform', `rotate(${(-DUMP_ANG*v).toFixed(2)} ${px} ${py})`))) return;
  // sand pours from the back corner onto a growing pile
  const hw = g.r.width*k*.34, hh = hw*.5, hx = wx(rotP(b[0], b[1]+b[3]*.3, -DUMP_ANG)[0]) + fwd - hw*.2;
  const pile = svgEl(`<svg viewBox="0 0 100 50" width="100%" height="100%" preserveAspectRatio="none"><path d="M0 50 Q20 8 50 4 Q80 8 100 50 Z" fill="#f2c46d" stroke="#c9963f" stroke-width="3"/><g fill="#e0ad55"><circle cx="35" cy="30" r="3"/><circle cx="60" cy="22" r="3"/><circle cx="70" cy="38" r="3"/><circle cx="25" cy="42" r="2.5"/></g></svg>`, hx - hw/2, g.gy - hh, hw, hh);
  pile.style.transformOrigin = '50% 100%'; pile.style.transform = 'scale(.2,0)';
  const lip = rotP(b[0]+b[2]*.03, b[1]+b[3]*.3, -DUMP_ANG), sx = wx(lip[0]) + fwd, sy = wy(lip[1]);   // the sand runs out over the back edge
  sfx('dirt', .8, ()=>noise(0, 1.8, .12, 1800, .5)); sfx('sand', .8);
  for(let n=0; n<40; n++){ const d = document.createElement('div'); d.className='fxo'; const sz = Math.max(5, hw*.04);
    Object.assign(d.style,{left:sx+'px', top:sy+'px', width:sz+'px', height:sz+'px', borderRadius:'50%', background: n%3 ? '#f2c46d' : '#d9a54f'}); fxl.appendChild(d);
    d.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${(hx - sx)*(0.7+Math.random()*.6)}px,${g.gy - hh*.6 - sy}px)`,opacity:1}],{duration:500, delay:n*40, easing:'ease-in', fill:'forwards'}).onfinish=()=>d.remove(); }
  if(!await glide(tok, 1900, 0, 1, t=>t, v=>pile.style.transform = `scale(${(.2+.8*v).toFixed(3)},${v.toFixed(3)})`)) return;
  sfx('dumpDown', .9, ()=>tone(330, 0, 1, 'sawtooth', .05, 220)); sfx('hiss', .35);
  if(!await glide(tok, 1000, 1, 0, ease, v=>body.setAttribute('transform', `rotate(${(-DUMP_ANG*v).toFixed(2)} ${px} ${py})`))) return;
  sfx('bang', .8);
  idle(); rig.done();
  engine(.9);
  const out = g.W - wx(T.view[0]) + 40, inn = -(wx(T.view[0]+T.view[2]) + 40);
  if(!await glide(tok, 1500, fwd, out, t=>t*t, x=>pose(x, 0, 0, k))) return;
  pile.animate([{opacity:1},{opacity:0}],{duration:400, fill:'forwards'}); await sleep(400); if(tok !== actTok) return; fxl.innerHTML = '';
  engine(.6, 1.2);
  if(!await glide(tok, 1500, inn, 0, t=>1-Math.pow(1-t,3), (x,p)=>pose(x, 0, 0, k+(1-k)*p))) return;
  sndHonk(); endAct(a);
}

