// ---------- spinning wheels: wheel sprites cut from the finished picture rotate while it moves ----------
function spinSvg(T, cls='final spinw'){
  if(!T.spin) return '';
  const im = (src,w)=>'<image href="'+src+'" x="'+w.x+'" y="'+w.y+'" width="'+w.w+'" height="'+w.h+'"/>';
  return '<g class="'+cls+'">' + T.spin.map((w,i)=>'<g class="whl" data-i="'+i+'">'+(w.hub ? im(w.hub.img, w.hub) : im(w.sp,w))+'</g>').join('') + T.spin.map(w=>im(w.oc,w)).join('') + '</g>';
}
function setSpin(svg, T, dist){
  svg.querySelectorAll('.whl').forEach(g=>{ const w0 = T.spin[g.dataset.i], a = dist / w0.r * 57.2958, w = w0.hub || w0;   // drawn in 3/4 view: only the hub turns
    g.setAttribute('transform', `translate(${w.cx} ${w.cy}) scale(${w.k} 1) rotate(${a.toFixed(2)}) scale(${(1/w.k).toFixed(4)} 1) translate(${-w.cx} ${-w.cy})`); });
}
// rotate the wheels by how far `el` has moved sideways; returns a stop function
function spinWhile(el, svg, T){
  if(!T.spin) return ()=>{};
  let on = true, last = null, dist = 0;
  (function f(){
    if(!on) return;
    let x;
    // _pan: how far the camera has gone along with it (the machine stands on screen, but rolls on in the scene)
    if(el._tx !== undefined) x = (el._tx + (el._pan || 0)) * T.view[2] / Math.max(1, svg.clientWidth * (el._k || 1));
    else { const m = new DOMMatrix(getComputedStyle(el).transform), r = svg.getBoundingClientRect(); x = m.m41 * T.view[2] / Math.max(1, r.width); }
    if(last !== null){ const d = x - last; if(Math.abs(d) < 200) dist += d * (el._flip || 1); }   // a jump (pose reset) is not a roll
    last = x; setSpin(svg, T, dist); requestAnimationFrame(f);
  })();
  return ()=>{ on = false; setSpin(svg, T, 0); };
}

