// tractor: the backhoe really digs: reach out, scoop the earth, lift it and pour it onto a new pile, twice; then a drive with a honk
function hoeRig(){   // the backhoe of the finished picture, in three jointed parts: arm (A), stick (B), bucket (C)
  const H = T.hoe, svg = stage.querySelector('svg'), fin = svg && svg.querySelector('image.final'), b = H && H.bbox; if(!H || !fin) return null;
  const href = fin.getAttribute('href'); fin.setAttribute('href', H.base);   // the same picture without its backhoe
  const mk = src=>{ const g = document.createElementNS(SVGNS,'g'); g.innerHTML = `<image href="${src}" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" preserveAspectRatio="none"/>`; svg.insertBefore(g, fin); return g; };
  // back to front: the bucket (inside wall, the earth in it, its outer shell), the stick, then the boom over it
  const gC = mk(H.C), gB = mk(H.B), gA = mk(H.A);
  const im2 = src=>{ const i = document.createElementNS(SVGNS,'image'); i.setAttribute('href', src); i.setAttribute('x', b[0]); i.setAttribute('y', b[1]); i.setAttribute('width', b[2]); i.setAttribute('height', b[3]); i.setAttribute('preserveAspectRatio','none'); gC.appendChild(i); return i; };
  const dirt = im2(H.D); dirt.style.opacity = 0; if(H.Co) im2(H.Co);   // the bucket full of earth
  const J = (p,a)=>`rotate(${a.toFixed(2)} ${p[0]} ${p[1]})`;
  const rot = (p, c, a)=>{ const r = a*Math.PI/180, x = p[0]-c[0], y = p[1]-c[1]; return [c[0] + x*Math.cos(r) - y*Math.sin(r), c[1] + x*Math.sin(r) + y*Math.cos(r)]; };
  const rig = {a:0, b:0, c:0, dirt,
    set(a, bb, c){ this.a=a; this.b=bb; this.c=c; const tA = J(H.J0,a), tB = tA+' '+J(H.J1,bb), tC = tB+' '+J(H.J2,c);
      gA.setAttribute('transform', tA); gB.setAttribute('transform', tB); gC.setAttribute('transform', tC); },
    pt(p, a=this.a, bb=this.b, c=this.c){ return rot(rot(rot(p, H.J2, c), H.J1, bb), H.J0, a); },   // where a bucket point is now (view coords)
    done(){ gA.remove(); gB.remove(); gC.remove(); fin.setAttribute('href', href); window._hoeRig = null; } };
  window._hoeRig = rig;
  return rig;
}
const HOE = {rest:[0,0,0], reach:[-56,66,32], dig:[-60,56,44], scoop:[-64,68,-28], lift:[20,14,-58], dump:[-52,108,80]};   // reach: teeth on the ground; dig: teeth deep in the pit; scoop: curled up full
async function actTractor(){
  const a = startAct(), g = geo(), {tok, svg} = a, k = g.k; a.bob.cancel(); if(actSpin) actSpin();
  const wx = vx => g.c0 + (g.X(vx) - g.c0)*k;
  const fwd = Math.min(g.r.width*k*.45, Math.max(0, g.W - wx(T.view[0]+T.view[2]) - 10));
  engine(.7, 1.2); actSpin = spinWhile(stage, svg, T);
  if(!await glide(tok, 1000, 0, fwd, ease, (x,p)=>pose(x, 0, 0, 1+(k-1)*p))) return;
  if(actSpin) actSpin(); actSpin = null;
  const rig = hoeRig(); if(!rig){ endAct(a); return; }
  const H = T.hoe, fx = vx => wx(vx) + fwd, sc = g.s*k;
  const img = (src, x, y, w, h)=>svgEl(`<img src="${src}" draggable="false" style="width:100%;height:100%;display:block">`, x, y, w, h);
  // the pit is dug where the bucket bites into the ground; the earth goes onto a pile further out
  const tR = rig.pt(H.tip, ...HOE.reach), pS = rig.pt(H.tip, ...HOE.dig), pD = rig.pt(H.mouth, ...HOE.dump);
  const pw = H.bw*1.6*sc, ph = pw*H.pitR*1.35, hx = fx(pS[0] + 10);
  const pit = img(H.pit, hx - pw/2, g.gy - ph*.16, pw, ph); pit.style.transformOrigin = '50% 16%'; pit.style.transform = 'scale(0)';
  const dw = H.bw*1.5*sc, dh = dw*H.heapR, dxp = Math.max(dw*.5, Math.min(fx(pD[0]), hx - pw*.42 - dw*.42));
  const pile = img(H.heap, dxp - dw/2, g.gy - dh*.92, dw, dh); pile.style.transformOrigin = '50% 92%'; pile.style.transform = 'scale(0)';
  const go = (from, to, ms, ez=ease, extra)=>glide(tok, ms, 0, 1, ez, v=>{ rig.set(...from.map((f,i)=>f + (to[i]-f)*v)); if(extra) extra(v); });
  const clods = (x, y, n, spread, down)=>{ for(let c=0;c<n;c++){ const sz = H.bw*sc*(.16+Math.random()*.12);
      const d = img(H.clods[c % H.clods.length], x - sz/2, y - sz/2, sz, sz*.6);
      const dx = (Math.random()-.5)*spread, up = down ? 0 : ph*(.8+Math.random()*1.2), fall = g.gy - y - (down ? dh*.4 : 0);
      d.animate([{transform:'translate(0,0) rotate(0deg)'},{transform:`translate(${dx*.6}px,${-up}px) rotate(${dx*.5}deg)`,offset:.4},{transform:`translate(${dx}px,${fall}px) rotate(${dx}deg)`,opacity:.3}],{duration:600+Math.random()*250, easing:'ease-in', fill:'forwards'}).onfinish=()=>d.remove(); } };
  let cur = HOE.rest; const idle = sfxLoop('idle', .6);   // the engine purrs while it digs
  for(let i=0;i<2;i++){
    sfx('hoe', .8, ()=>tone(200, 0, .5, 'sawtooth', .04, 260));
    if(!await go(cur, HOE.reach, 650)) return;
    sfx('scrape', .9, ()=>noise(0, .45, .25, 500, .8));
    // the teeth bite into the ground and drag back: the pit opens (deeper the second time)
    if(!await go(HOE.reach, HOE.dig, 650, ease, v=>{ const p = i*.6 + v*(i ? .4 : .6); pit.style.transform = `scale(${.4+.6*p},${p})`; })) return;
    { const t = rig.pt(H.tip); clods(fx(t[0]), g.gy, 3, pw*.5, false); }
    // then the bucket curls up, full of earth
    if(!await go(HOE.dig, HOE.scoop, 600, ease, v=>{ rig.dirt.style.opacity = clamp(v*2, 0, 1); })) return;
    { const t = rig.pt(H.tip); clods(fx(t[0]), g.gy - ph*.1, 4, pw*.6, false); }
    sfx('hoe', .8, ()=>tone(220, 0, .5, 'sawtooth', .04, 300));
    if(!await go(HOE.scoop, HOE.lift, 650)) return;
    if(!await go(HOE.lift, HOE.dump, 700, ease, v=>{ if(v > .55) rig.dirt.style.opacity = clamp(1-(v-.55)*3, 0, 1); })) return;
    { const m = rig.pt(H.mouth); clods(fx(m[0]), g.vy(m[1]), 6, dw*.5, true); }
    setTimeout(()=>{ sfx('dirt', .7, ()=>noise(0, .25, .2, 400, .8)); pile.style.transition = 'transform .3s cubic-bezier(.3,1.5,.5,1)'; pile.style.transform = `scale(${i ? 1 : .65})`; }, 420);
    cur = HOE.dump;
  }
  if(!await go(cur, HOE.rest, 700)) return;
  rig.done(); idle();
  await sleep(400); if(tok !== actTok) return;
  // drive off with a puff of smoke; the piles go while it is away
  engine(.9); actSpin = spinWhile(stage, svg, T);
  const out = g.W - wx(T.view[0]) + 40, inn = -(wx(T.view[0]+T.view[2]) + 40);
  const pf = setInterval(()=>smokePuff(svg, T, L.pipe), 150);
  if(!await glide(tok, 1500, fwd, out, t=>t*t, x=>pose(x, 0, 0, k))){ clearInterval(pf); return; }
  clearInterval(pf); fxl.innerHTML = ''; engine(.6, 1.2);
  if(!await glide(tok, 1500, inn, 0, t=>1-Math.pow(1-t,3), (x,p)=>pose(x, 0, 0, k+(1-k)*p))) return;
  sndHonk(); endAct(a);
}

