// tractor: the backhoe really digs: reach out, scoop the earth, lift it out over a new pile and slowly turn the bucket over so the earth pours down onto it, twice; then a drive with a honk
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
    done(){ gA.remove(); gB.remove(); gC.remove(); fin.setAttribute('href', href); if(window._actRig === rig) window._actRig = null; } };
  window._actRig = rig;
  return rig;
}
// reach: teeth on the ground; dig: teeth deep in the pit; scoop: curled up full; lift: straight up out of the pit;
// carry: held out over the pile, still full; pour: turned over, mouth down (the earth slides out over the teeth)
const HOE = {rest:[0,0,0], reach:[-56,66,32], dig:[-60,56,44], scoop:[-64,68,-28], lift:[-25,45,-40], carry:[-46,98,-72], pour:[-46,98,95]};
async function actTractor(){
  const a = startAct(), g = geo(), {tok, svg} = a, k = g.k; a.bob.cancel(); if(actSpin) actSpin();
  const wx = vx => g.c0 + (g.X(vx) - g.c0)*k;
  const fwd = Math.min(g.r.width*k*.45, Math.max(0, g.W - wx(T.view[0]+T.view[2]) - 10));
  engine(.7, 1.2); actSpin = spinWhile(stage, svg, T);
  if(!await glide(tok, 1000, 0, fwd, ease, (x,p)=>pose(x, 0, 0, 1+(k-1)*p))) return;
  if(actSpin) actSpin(); actSpin = null;
  const rig = hoeRig(); if(!rig){ endAct(a); return; }
  const H = T.hoe, fx = vx => wx(vx) + fwd, sc = g.s*k, scr = p => [fx(p[0]), g.vy(p[1])];
  const img = (src, x, y, w, h)=>svgEl(`<img src="${src}" draggable="false" style="width:100%;height:100%;display:block">`, x, y, w, h);
  const C = HOE.pour[2], lerp = (p, q, u)=>[p[0] + (q[0]-p[0])*u, p[1] + (q[1]-p[1])*u];
  // where the earth leaves the bucket: over the teeth while it tips, out of the whole mouth once it is upside down
  const spout = (c=rig.c)=>lerp(H.tip, H.mouth, clamp((c - 20)/(C - 20), 0, 1)*.6);
  // the pit is dug where the bucket bites into the ground; the earth goes onto a pile right under the turned-over bucket
  const pS = rig.pt(H.tip, ...HOE.dig);
  const pw = H.bw*1.6*sc, ph = pw*H.pitR*1.35, hx = fx(pS[0] + 10);
  const pit = img(H.pit, hx - pw/2, g.gy - ph*.16, pw, ph); pit.style.transformOrigin = '50% 16%'; pit.style.transform = 'scale(0)';
  const under = c => fx(rig.pt(spout(c), HOE.pour[0], HOE.pour[1], c)[0]);
  const dw = H.bw*1.5*sc, dh = dw*H.heapR, dxp = Math.max(dw*.5, Math.min((under(50) + under(C))/2, hx - pw*.42 - dw*.42));
  const pile = img(H.heap, dxp - dw/2, g.gy - dh*.92, dw, dh); pile.style.transformOrigin = '50% 92%'; pile.style.transform = 'scale(0)';
  let heap = 0; const grow = s=>{ heap = Math.max(heap, s); pile.style.transition = 'transform .14s cubic-bezier(.3,1.6,.5,1)'; pile.style.transform = `scale(${heap})`; };
  const go = (from, to, ms, ez=ease, extra)=>glide(tok, ms, 0, 1, ez, v=>{ rig.set(...from.map((f,i)=>f + (to[i]-f)*v)); if(extra) extra(v); });
  const clods = (x, y, n, spread)=>{ for(let c=0;c<n;c++){ const sz = H.bw*sc*(.16+Math.random()*.12);   // kicked up out of the pit
      const d = img(H.clods[c % H.clods.length], x - sz/2, y - sz/2, sz, sz*.6);
      const dx = (Math.random()-.5)*spread, up = ph*(.8+Math.random()*1.2), fall = g.gy - y;
      d.animate([{transform:'translate(0,0) rotate(0deg)'},{transform:`translate(${dx*.6}px,${-up}px) rotate(${dx*.5}deg)`,offset:.4},{transform:`translate(${dx}px,${fall}px) rotate(${dx}deg)`,opacity:.3}],{duration:600+Math.random()*250, easing:'ease-in', fill:'forwards'}).onfinish=()=>d.remove(); } };
  // one lump of the pour: it slips off the bucket, falls under gravity and lands on the pile, which grows a bit
  const G = 1900*sc, lump = (x0, y0, big, onLand)=>{
    const sz = H.bw*sc*(big ? .17+Math.random()*.13 : .07+Math.random()*.06), off = (Math.random()-.5)*dw*.4, x1 = dxp + off;
    const y1 = g.gy - dh*.82*Math.max(heap, .25)*(1 - Math.abs(off)/(dw*.5)) - sz*.2;
    const vy0 = G*.04, h = Math.max(4, y1 - y0), t = (-vy0 + Math.sqrt(vy0*vy0 + 2*G*h))/G, spin = (Math.random()-.5)*240;
    const d = big ? img(H.clods[Math.floor(Math.random()*H.clods.length)], x0 - sz/2, y0 - sz*.3, sz, sz*.6)
                  : svgEl(`<div style="width:100%;height:100%;border-radius:50%;background:${Math.random() < .5 ? '#7a4a24' : '#94602f'}"></div>`, x0 - sz/2, y0 - sz/2, sz, sz);
    const kf = []; for(let s=0;s<=8;s++){ const u = s/8, tt = t*u;
      kf.push({transform:`translate(${(x1 - x0)*u}px,${vy0*tt + G*tt*tt/2}px) rotate(${spin*u}deg)`, opacity: s === 8 ? .2 : 1}); }
    d.animate(kf, {duration:Math.max(220, t*1000), fill:'forwards'}).onfinish = ()=>{ d.remove(); if(tok === actTok && onLand) onLand(); };
  };
  let cur = HOE.rest; const idle = sfxLoop('idle', .6);   // the engine purrs while it digs
  for(let i=0;i<2;i++){
    sfx('hoe', .8, ()=>tone(200, 0, .5, 'sawtooth', .04, 260));
    if(!await go(cur, HOE.reach, 650)) return;
    sfx('scrape', .9, ()=>noise(0, .45, .25, 500, .8));
    // the teeth bite into the ground and drag back: the pit opens (deeper the second time)
    if(!await go(HOE.reach, HOE.dig, 650, ease, v=>{ const p = i*.6 + v*(i ? .4 : .6); pit.style.transform = `scale(${.4+.6*p},${p})`; })) return;
    { const t = rig.pt(H.tip); clods(fx(t[0]), g.gy, 3, pw*.5); }
    // then the bucket curls up, full of earth
    rig.dirt.removeAttribute('transform');
    if(!await go(HOE.dig, HOE.scoop, 600, ease, v=>{ rig.dirt.style.opacity = clamp(v*2, 0, 1); })) return;
    { const t = rig.pt(H.tip); clods(fx(t[0]), g.gy - ph*.1, 4, pw*.6); }
    // up out of the pit, then out over the place for the pile, keeping the bucket level so nothing spills
    sfx('hoe', .8, ()=>tone(220, 0, .5, 'sawtooth', .04, 300));
    if(!await go(HOE.scoop, HOE.lift, 550)) return;
    if(!await go(HOE.lift, HOE.carry, 600)) return;
    // the bucket turns over slowly: the earth slides out over the teeth and pours down onto the pile
    const s0 = i ? .62 : 0, s1 = i ? 1 : .62, N = 28, tv = [H.tip[0]-H.mouth[0], H.tip[1]-H.mouth[1]];
    let sent = 0, landed = 0, heard = false;
    const land = ()=>{ landed++; if(!heard){ heard = true; sfx('dirt', .7, ()=>noise(0, .25, .2, 400, .8)); } grow(s0 + (s1 - s0)*Math.min(1, landed/(N - 2))); };
    sfx('sand', .6);
    if(!await go(HOE.carry, HOE.pour, 1400, t=>t<.5 ? 2*t*t : 1-Math.pow(-2*t+2, 2)/2, v=>{
      const c = rig.c, p = clamp((c - 10)/(C - 25), 0, 1), q = p*p;
      rig.dirt.setAttribute('transform', `translate(${tv[0]*q*.45} ${tv[1]*q*.45}) translate(${H.tip[0]} ${H.tip[1]}) scale(${1 - .6*q}) translate(${-H.tip[0]} ${-H.tip[1]})`);
      rig.dirt.style.opacity = clamp(2.2*(1 - p), 0, 1);
      const want = Math.round(N*clamp((c - 10)/(C - 10), 0, 1));   // the earth leaves evenly as the bucket turns
      while(sent < want){ const o = scr(rig.pt(spout())); lump(o[0] + (Math.random()-.5)*H.bw*sc*.14, o[1] + (Math.random()-.5)*H.bw*sc*.06, sent % 3 !== 2, land); sent++; }
    })) return;
    // and a shake to knock the last crumbs out
    let sh = HOE.pour;
    for(const dc of [-14, 8, -8, 0]){ const to = [sh[0], sh[1], C + dc];
      if(!await go(sh, to, 110, t=>t)) return; sh = to;
      if(dc === -14){ sfx('dirt', .35, ()=>noise(0, .15, .12, 400, .8)); for(let j=0;j<3;j++){ const o = scr(rig.pt(spout())); lump(o[0] + (Math.random()-.5)*H.bw*sc*.3, o[1], false, null); } } }
    await sleep(250); if(tok !== actTok) return; grow(s1);
    cur = HOE.pour;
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

