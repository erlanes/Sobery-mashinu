// a ramp in the play area; returns its height profile h(x)
function makeRamp(g, x0, x1, x2, x3, H, kicker){
  const w = x3 - x0, pts = kicker ? `0,${H} ${x2-x0},0 ${w},0 ${w},${H}` : `0,${H} ${x1-x0},0 ${x2-x0},0 ${w},${H}`;
  const stripe = kicker ? `M0 ${H} L${x2-x0} 0` : `M0 ${H} L${x1-x0} 0 L${x2-x0} 0 L${w} ${H}`;
  const el = svgEl(`<svg viewBox="-4 -4 ${w+8} ${H+8}" width="100%" height="100%" overflow="visible"><defs><pattern id="pl${actTok}" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#c98b4f"/><path d="M0 25 H26" stroke="#9c6633" stroke-width="3"/></pattern></defs><polygon points="${pts}" fill="url(#pl${actTok})" stroke="#6d4320" stroke-width="5" stroke-linejoin="round"/><path d="${stripe}" fill="none" stroke="#ffd21f" stroke-width="9" stroke-dasharray="18 14" stroke-linejoin="round"/></svg>`, x0-4, g.gy - H - 4, w+8, H+8);
  el.style.transformOrigin = '50% 100%';
  el.animate([{transform:'scaleY(0)'},{transform:'scaleY(1.08)',offset:.75},{transform:'scaleY(1)'}],{duration:500, easing:'ease-out'});
  const h = kicker ? (x=> x<=x0||x>x3 ? 0 : x<x2 ? H*(x-x0)/(x2-x0) : H)
                   : (x=> x<=x0||x>=x3 ? 0 : x<x1 ? H*(x-x0)/(x1-x0) : x<=x2 ? H : H*(x3-x)/(x3-x2));
  return {el, h};
}
// the machine's lift and tilt from the heights under its two wheels
function rideOn(g, k, h, x){
  const xr = g.c0 + (g.X(g.rearX) - g.c0)*k + x, xf = g.c0 + (g.X(g.frontX) - g.c0)*k + x, hr = h(xr), hf = h(xf);
  return [(hr + hf)/2, -Math.atan2(hf - hr, xf - xr) * 57.2958];
}


// a half-arch ramp (quarter pipe): a circle arc from the ground up to a lip at angle th, a short deck, a straight back
function makeArc(g, x0, H, th, deck){
  const R = H/(1 - Math.cos(th)), L = R*Math.sin(th), w = L + deck, x2 = x0 + L, id = 'pl' + actTok;
  const el = svgEl(`<svg viewBox="-4 -4 ${w+8} ${H+8}" width="100%" height="100%" overflow="visible"><defs><pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#c98b4f"/><path d="M0 25 H26" stroke="#9c6633" stroke-width="3"/></pattern></defs>`
    + `<path d="M0 ${H} A${R} ${R} 0 0 0 ${L} 0 L${w} 0 L${w} ${H} Z" fill="url(#${id})" stroke="#6d4320" stroke-width="5" stroke-linejoin="round"/>`
    + `<path d="M${L*.55} ${H} L${L*.55} ${H - (R - Math.sqrt(R*R - L*L*.3025))} M${L*.82} ${H} L${L*.82} ${H - (R - Math.sqrt(R*R - L*L*.6724))}" stroke="#9c6633" stroke-width="4"/>`
    + `<path d="M0 ${H} A${R} ${R} 0 0 0 ${L} 0" fill="none" stroke="#ffd21f" stroke-width="9" stroke-dasharray="18 14"/>`
    + `<path d="M${L-2} 0 H${w}" stroke="#8a8f96" stroke-width="7" stroke-linecap="round"/></svg>`, x0-4, g.gy - H - 4, w+8, H+8);
  el.style.transformOrigin = '50% 100%';
  el.animate([{transform:'scaleY(0)'},{transform:'scaleY(1.06)',offset:.75},{transform:'scaleY(1)'}],{duration:500, easing:'ease-out'});
  // height under a wheel; past the lip the wheel goes on along the tangent (it is leaving the ramp)
  const h = x => x <= x0 ? 0 : x <= x2 ? R - Math.sqrt(Math.max(0, R*R - (x-x0)*(x-x0))) : H + (x - x2)*Math.tan(th);
  return {el, h, x2, x3:x2 + deck, L};
}
