// roller: heaps of asphalt drop in front, the roller flattens them into a smooth road and rolls on all the time it paves.
// The camera rides along over a background that repeats itself (loopBg, one turn = BG_T units); after exactly one turn
// the roller stops where it stood and the picture is the very same as before the show — then it honks once.

// the new road and the sand ahead of it, drawn into the background picture itself (its 1200x800 units), so they slide
// with the picture. E: where the new asphalt ends (right behind the drum), units.
// Bottom to top: sand that hides the painted road ahead (a copy of the picture's own sand and dots, from E on),
// the new asphalt, its soft edge — all with the picture's own numbers, so at E = 560 it is the picture itself, and at
// E = 560 + BG_T it is the picture one turn on. It goes in under the picture's green strip of grass along the road
// (`.kerb`, its last layer), so that strip lies on top just as in the picture (drawn twice, its soft edges would show).
// The new asphalt only fills the sand between the painted road (0…560) and the painted road of the next mirror copy
// (from 2399 - 560 on): over the painted road itself it would hide its faint joins and the picture would not be the same.
// Further on only its last bit (.rlTip), where the sand overlaps the painted road, goes up to E (drawn once: a soft edge
// drawn twice would show)
const RL_A = 2, RL_B = 2399 - 560 + 6;
function rollerWorld(E){
  const sv = document.querySelector('#bg svg'); if(!sv) return null;
  bgTidy();
  const sand = sv.querySelector(':scope > .sand'), dots = sv.querySelector(':scope > .dots'), kerb = sv.querySelector(':scope > .kerb');
  const one = (sand ? sand.outerHTML : '') + (dots ? dots.outerHTML : '');
  const cover = one + BG_COPIES.map(([tx, f]) => `<g transform="translate(${tx} 0)${f < 0 ? ' scale(-1 1)' : ''}">${one}</g>`).join('');
  const html = `<g class="fxbg"><clipPath id="rlAhead"><rect class="rlClip" x="0" y="600" width="6000" height="200"/></clipPath>`
    + `<g clip-path="url(#rlAhead)">${cover}</g>`
    + `<rect class="rlRoad" x="${RL_A}" y="620" width="0" height="180" fill="#4f565e"/><rect class="rlTip" x="0" y="620" width="0" height="180" fill="#4f565e"/>`
    + `<path class="rlEdge" d="M560 620 Q585 710 560 800 L620 800 Q640 710 620 620 Z" fill="#4f565e" opacity=".5"/>`
    + (kerb ? '' : '<rect x="-1200" y="612" width="6000" height="12" fill="#8bc65a"/>') + '</g>';
  if(kerb) kerb.insertAdjacentHTML('beforebegin', html); else sv.insertAdjacentHTML('beforeend', html);
  rollerWorldSet(E);
  return sv.querySelector('.fxbg');
}
function rollerWorldSet(E){
  const w = document.querySelector('#bg .fxbg'); if(!w) return;
  w.setAttribute('data-e', E);
  w.querySelector('.rlClip').setAttribute('x', E - 6);   // the sand overlaps the road a little: no thin line between them
  w.querySelector('.rlRoad').setAttribute('width', clamp(E, RL_A, RL_B) - RL_A);
  const tip = w.querySelector('.rlTip'), t0 = Math.max(RL_B, E - 8);
  tip.setAttribute('x', t0); tip.setAttribute('width', Math.max(0, E - t0));
  w.querySelector('.rlEdge').setAttribute('transform', `translate(${E - 560} 0)`);
}
const RL_HEAP = '<svg viewBox="0 0 100 50" width="100%" height="100%" preserveAspectRatio="none"><path d="M2 50 Q14 8 50 4 Q86 8 98 50 Z" fill="#4a4f55" stroke="#2b2f33" stroke-width="3"/><g fill="#6b7178"><circle cx="30" cy="30" r="4"/><circle cx="55" cy="20" r="5"/><circle cx="70" cy="36" r="4"/><circle cx="45" cy="40" r="3"/><circle cx="20" cy="42" r="3"/></g><path d="M30 14 Q45 8 60 10" stroke="#8a9097" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';

async function actRoller(){
  const a = startAct(), g = geo(), {tok} = a, k = g.k, W = g.W, t0 = performance.now();
  const wx = vx => g.c0 + (g.X(vx) - g.c0) * k;            // x of a point of the machine (scaled), before moving
  const drum = T.slots.drum.bbox, dC = wx(drum[0] + drum[2]/2), dF = wx(drum[0] + drum[2]), rw = g.r.width * k;
  const bgm = bgMap(), bs = bgm.x(1) - bgm.x(0), Tpx = BG_T * bs;   // px per unit of the picture; one turn of it, px
  rollerWorld(560);                                         // at first exactly the picture under it
  // the heaps and the roller's way: xw is where the roller is in the scene (px from its place at rest)
  const world = svgEl('', 0, 0, W, g.gy*2); world.style.willChange = 'transform';
  const back = -Math.min(g.r.width * .35, W * .3);
  // the drive: speed up 0.7 s, roll at about half a roller a second, slow down 1 s; one turn of the picture in all
  const L = Tpx - back, ta = 700, td = 1000, D = clamp(L / (rw*.5) + (ta + td)/2000, 6.5, 8.5) * 1000, v = L / (D - (ta + td)/2);
  const xAt = t => t < ta ? v*t*t/(2*ta) : t < D - td ? v*(t - ta/2) : L - v*(D - t)*(D - t)/(2*td);    // way gone after t ms
  const tAt = x => x < v*ta/2 ? Math.sqrt(2*ta*x/v) : x <= L - v*td/2 ? x/v + ta/2 : D - Math.sqrt(Math.max(0, 2*td*(L - x)/v));
  // the camera: it starts to follow softly while the roller speeds up, keeps it a bit ahead of its place, and at the
  // end lets it come back to its place as everything stops (camera speed never below zero, zero at the stop)
  const R = W * .15, xa = Math.max(W * .05 - R, back + W * .02), Le = W * .35;
  const panOf = xw => { const u = xw - xa, base = u <= 0 ? 0 : u < 2*R ? u*u/(4*R) : u - R;
    if(xw <= Tpx - Le) return base;
    const t = clamp((xw - (Tpx - Le)) / Le, 0, 1); return base + (xw - base) * t*t*(3 - 2*t); };
  // heaps: three drop in front of the drum while it still rolls back; more of them lie on the sand further on
  const start = dF + back + rw*.04, room = W - start, n = 3;
  const gap = Math.max(rw*.24, room / n), hw = Math.min(rw*.22, gap*.8), hh = hw*.5;
  const heaps = [], heap = cx => { const h = svgEl(RL_HEAP, cx - hw/2, g.gy - hh, hw, hh, world); h.style.transformOrigin = '50% 100%'; heaps.push({el:h, cx}); return h; };
  for(let i=0;i<n;i++){
    heap(start + gap*(i+.5)).animate([{transform:`translateY(${-g.gy-hh}px)`},{transform:'translateY(0)',offset:.7},{transform:'translateY(0) scale(1.15,.8)',offset:.85},{transform:'translateY(0)'}],
      {duration:650, delay:400 + i*260, easing:'ease-in', fill:'backwards'});
    setTimeout(()=>{ if(tok === actTok) sfx('pile', .8, sndThud); }, 400 + i*260 + 455);
  }
  const flatAt = cx => tAt(cx + hw*.55 - dC - back);       // when the drum has flattened a heap, ms of the drive
  for(let cx = Math.max(heaps[n-1].cx + Math.max(1.5*v*1000, .9*rw), W + hw); flatAt(cx) <= D - 1000; cx += Math.max(1.5*v*1000, .9*rw)) heap(cx);
  // 1. back up (beep-beep)
  sfx('reverse', .8, ()=>{ for(let i=0;i<3;i++) sndBeep(i*.35); });
  if(!await glide(tok, 1000, 0, back, ease, (x,p)=>pose(x, 0, 0, 1 + (k-1)*p))) return;
  await sleep(Math.max(0, t0 + 400 + (n-1)*260 + 455 - performance.now())); if(tok !== actTok) return;   // the last heap has landed
  // 2. roll on and pave: the asphalt comes out right behind the drum, the camera rides along, the picture goes round
  engine(.9); let purr = sfxLoop('idle', .45), crunchAt = 0;
  if(!await glide(tok, D, back, Tpx, p => xAt(p*D) / L, (xw, p)=>{
    const pan = panOf(xw), ms = p*D, d = dC + xw;
    pose(xw - pan, 0, 0, k); stage._pan = pan;
    world.style.transform = `translateX(${-pan}px)`; bgPan(pan / bs, 0);   // the sky stands, the ground goes by
    rollerWorldSet(Math.max(560, 560 + xw / bs));
    heaps.forEach(hp=>{ if(hp.done) return; const q = clamp((d - (hp.cx - hw*.55)) / (hw*1.1), 0, 1);
      if(q > 0 && !hp.hit){ hp.hit = true; if(ms >= crunchAt){ sfx('crunch', .85); crunchAt = ms + 1300; } }
      hp.el.style.transform = `scaleY(${(1-q).toFixed(3)})`; if(q >= 1){ hp.el.style.opacity = 0; hp.done = true; } });
    if(purr && ms >= D - 300){ purr(); purr = null; }
  })) return;
  // 3. one turn of the picture: it is the very same as at the start, so put everything back at once — nothing moves
  bgPan(0); bgTidy(); fxl.innerHTML = ''; pose(0, 0, 0, k); delete stage._pan;
  await sleep(150); if(tok !== actTok) return;
  sndHonk(); endAct(a);
}
