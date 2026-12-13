// ---------- the parts strip scrolls with a sideways swipe (also over the parts), the arrows or the mouse wheel; a part is picked up by a move up, down or slantwise, or after a short hold in any direction ----------
tray.addEventListener('pointerdown', e=>{ if(e.pointerType==='mouse' && !e.target.closest('.item')) mscroll = {id:e.pointerId, x0:e.clientX, s0:tray.scrollLeft}; });
tray.addEventListener('wheel', e=>{ const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if(!d) return; e.preventDefault(); tray.scrollLeft += d; }, {passive:false});
document.body.insertAdjacentHTML('beforeend', '<button class="tarr" id="tarrL" aria-label="Назад">‹</button><button class="tarr" id="tarrR" aria-label="Вперёд">›</button>');
const tarrL = document.getElementById('tarrL'), tarrR = document.getElementById('tarrR');
tarrL.addEventListener('click', e=>{ e.stopPropagation(); tray.scrollBy({left:-tray.clientWidth*.7, behavior:'smooth'}); });
tarrR.addEventListener('click', e=>{ e.stopPropagation(); tray.scrollBy({left:tray.clientWidth*.7, behavior:'smooth'}); });
function arrows(){
  const r = tray.getBoundingClientRect(), max = tray.scrollWidth - tray.clientWidth, on = max > 4 && overlay.classList.contains('hide') && !tray.classList.contains('won');
  const sz = Math.min(66, r.height*.5, Math.max(44, r.width*.12)), top = (r.top + r.height/2 - sz/2) + 'px';
  Object.assign(tarrL.style, {top, left:(r.left + 8)+'px', width:sz+'px', height:sz+'px'});
  Object.assign(tarrR.style, {top, left:(r.right - sz - 8)+'px', width:sz+'px', height:sz+'px'});
  tarrL.classList.toggle('on', on && tray.scrollLeft > 4); tarrR.classList.toggle('on', on && tray.scrollLeft < max - 4);
}
tray.addEventListener('scroll', arrows, {passive:true}); setInterval(arrows, 500);
let HOLD_MS = 150, TAP_R = 36;   // a still finger picks the part up after HOLD_MS; let go within TAP_R px of the touch = a tap
function pend(e, d){
  if(drag || pending || !d.isConnected) return;
  pending = {d, id:e.pointerId, x:e.clientX, y:e.clientY, last:e, mouse:e.pointerType === 'mouse'};
  d.classList.add('press');
  pending.t = setTimeout(()=>{ if(pending){ const p = pending; clearPend(); startDrag(p.last, p.d, p.x, p.y); } }, HOLD_MS);
}
function clearPend(){ if(pending){ clearTimeout(pending.t); pending.d.classList.remove('press'); pending = null; } }
function startDrag(e, d, sx, sy){
  if(drag || !d.isConnected) return;
  if(e.cancelable) e.preventDefault(); audio(); sndPick(); showLabel(labelFor(d._it)); playVoice(d._it.id);
  let [w,h] = sceneSize(d._it);
  const m = Math.max(w,h), minS = 80; if(m < minS){ w*=minS/m; h*=minS/m; }
  const el = document.createElement('div'); el.id='drag'; addImg(el, d._it.img, '');
  document.body.appendChild(el);
  const lift = Math.min(h*.45, 70);
  drag = {d, el, w, h, lift, id:e.pointerId, x:e.clientX, y:e.clientY, sx, sy};
  const tr = d.getBoundingClientRect();
  drag.home = {x:tr.left+tr.width/2, y:tr.top+tr.height/2, w:tr.width*.84, h:tr.height*.84};
  place(el, e.clientX, e.clientY - lift, w, h);
  d.classList.add('hidden');
  try{ d.setPointerCapture(e.pointerId); }catch(_){}
}
// easy mode: the free place this part can go to now (its own place first; eyes wait for the hood)
function easySlot(it){
  const ok = k => SLOTS[k] && !filled[k] && SLOTS[k].type===it.type && !(SLOTS[k].after && !filled[SLOTS[k].after]);
  if(ok(it.scene)) return it.scene;
  for(const k in SLOTS) if(ok(k)) return k;
  return null;
}
// easy mode, a tap: the part says its name above the finger, then flies to its place by itself
function autoPlace(k){
  const me = drag; me.busy = true;
  const b = clipBuf[VOICE[me.d._it.id]], wait = b ? Math.max(250, Math.min(1000, b.duration*1000 - 550)) : 350;
  setTimeout(()=>{ if(drag === me) success(k); }, wait);
}
function place(el, cx, cy, w, h){ Object.assign(el.style,{left:(cx-w/2)+'px', top:(cy-h/2)+'px', width:w+'px', height:h+'px'}); }
addEventListener('pointermove', e=>{
  if(pending && e.pointerId===pending.id){
    pending.last = e;
    const dx = e.clientX-pending.x, dy = e.clientY-pending.y;
    if(Math.hypot(dx,dy) > 10){
      const p = pending;
      if(Math.abs(dy) >= Math.abs(dx)*0.7){ clearPend(); startDrag(e, p.d, p.x, p.y); }   // up, down or slantwise: pick the part up
      else if(p.mouse){ clearPend(); mscroll = {id:e.pointerId, x0:p.x, s0:tray.scrollLeft}; }   // mouse sideways: scroll the strip
      else { clearTimeout(p.t); p.t = 0; p.d.classList.remove('press'); }   // finger sideways: the browser scrolls the strip (pointercancel); a short slide is still a tap
    }
    return;
  }
  if(mscroll && e.pointerId===mscroll.id){ tray.scrollLeft = mscroll.s0 - (e.clientX - mscroll.x0); return;
  }
  if(!drag || e.pointerId!==drag.id || drag.busy) return;
  e.preventDefault(); drag.x=e.clientX; drag.y=e.clientY;
  place(drag.el, e.clientX, e.clientY-drag.lift, drag.w, drag.h);
}, {passive:false});
addEventListener('pointerup', e=>{
  mscroll = null;
  if(pending && e.pointerId===pending.id){   // a quick tap: in easy mode the part goes to its place
    const p = pending; clearPend(); const k = easyMode && Math.hypot(e.clientX-p.x, e.clientY-p.y) <= TAP_R && easySlot(p.d._it);
    if(k){ startDrag(e, p.d, p.x, p.y); if(drag) autoPlace(k); }
    else if(easyMode){ const pre = blockedBy(p.d._it); if(pre) sayFirst(pre); }
    return;
  }
  if(drag && e.pointerId===drag.id && !drag.busy){
    if(Math.hypot(e.clientX-drag.sx, e.clientY-drag.sy) > TAP_R) return drop();
    const k = easyMode && easySlot(drag.d._it);   // pressed (a slow or shaky tap) and let go on the spot: easy mode places it, otherwise it just goes back
    if(k) autoPlace(k); else { const pre = easyMode && blockedBy(drag.d._it); if(pre) sayFirst(pre); goHome(false); }
  }
});
addEventListener('pointercancel', e=>{ if(pending && e.pointerId===pending.id) clearPend(); if(drag && e.pointerId===drag.id && !drag.busy) goHome(false); });

function slotRect(k){
  const r = stage.getBoundingClientRect(), b = T.slots[k].bbox, s = r.width/T.view[2];
  return {x:r.left+(b[0]-pad-T.view[0])*s, y:r.top+(b[1]-pad-T.view[1])*s, w:(b[2]+2*pad)*s, h:(b[3]+2*pad)*s};
}
function drop(){
  const it = drag.d._it, cx = drag.x, cy = drag.y - drag.lift;
  // nearest free slot of the same type
  let best=null, bd=1e9;
  for(const k in SLOTS){
    if(filled[k] || SLOTS[k].type!==it.type) continue;
    if(SLOTS[k].after && !filled[SLOTS[k].after]) continue;
    const s = slotRect(k), dx = cx-(s.x+s.w/2), dy = cy-(s.y+s.h/2), dist = Math.hypot(dx,dy);
    const thr = Math.max(s.w,s.h)*.6 + 40;
    if(dist<thr && dist<bd){ bd=dist; best=k; }
  }
  if(best) return success(best);
  for(const k in SLOTS) if(SLOTS[k].type===it.type && SLOTS[k].after && !filled[SLOTS[k].after]){   // eyes go on after the hood
    const pre = blockedBy(it); if(pre) sayFirst(pre);   // «Сначала поставь капот»
    return goHome(false);
  }
  const r = stage.getBoundingClientRect(), m = 20;
  const over = cx>r.left-m && cx<r.right+m && cy>r.top-m && cy<r.bottom+m;
  if(over) return fail(cx, cy);
  goHome(false);
}
function mark(ok, x, y){
  const m = document.createElement('div'); m.className='mark';
  m.innerHTML = ok
    ? '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#2fb24a" stroke="#fff" stroke-width="6"/><path d="M27 52 L44 68 L74 34" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#e53935" stroke="#fff" stroke-width="6"/><path d="M32 32 L68 68 M68 32 L32 68" stroke="#fff" stroke-width="12" stroke-linecap="round"/></svg>';
  m.style.left = x+'px'; m.style.top = y+'px';
  document.body.appendChild(m); setTimeout(()=>m.remove(), 1300);
}
function showFinal(){
  stage.classList.add('done');
  const svg = stage.querySelector('svg');
  [...svg.children].forEach(n=>{ if(!n.classList.contains('final')){ if(n.dataset.pd === undefined) n.dataset.pd = n.style.display; n.style.display='none'; } else { n.style.display=''; n.style.opacity='1'; } });
}
function success(k){
  hideLabel(900);
  const {el, d} = drag; drag.busy = true;
  const s = slotRect(k);
  // the dropped wheel may be the other wheel: show the slot's own picture
  el.querySelector('img').src = partSrc(k);
  el.classList.add('fly');
  requestAnimationFrame(()=>place(el, s.x+s.w/2, s.y+s.h/2, s.w, s.h));
  filled[k] = true;
  for(const q in SLOTS) if(SLOTS[q].after===k && ghostEls[q]) ghostEls[q].style.display='';
  for(const q in (L.hideUntil||{})) if(L.hideUntil[q]===k) setTimeout(()=>{ const f=document.getElementById('hu_'+q); if(f){ f.style.display=''; f.animate([{transform:'scale(1.25)',opacity:.3},{transform:'scale(1)',opacity:1}],{duration:400,easing:'ease-out'}); } }, 330);
  if(L.far[k]) setTimeout(()=>{ const f=document.getElementById(L.far[k]); if(f) f.style.display=''; }, 290);   // far-side wheel comes with the near one
  setTimeout(()=>{
    partEls[k].classList.add('on'); ghostEls[k].classList.add('off');
    const w = SLOTS[k].with; if(w && partEls[w]){ partEls[w].classList.add('on'); ghostEls[w].classList.add('off'); }
    el.remove(); d.remove(); drag = null; layoutTray();
    sndSnap(); mark(true, s.x+s.w/2, s.y+s.h/2); setTimeout(sndDing, 120); 
    if(Object.keys(filled).length === Object.keys(SLOTS).length){ showFinal(); setTimeout(win, 300); }
    else if(SLOTS[k].say){ showLabel(SLOTS[k].name); if(!playClip(SLOTS[k].say, 380)) playPhrase('good', 380); }   // «Левое крыло»
    else playPhrase('good', 380);
  }, 290);
}
function fail(x, y){
  hideLabel(900);
  drag.busy = true; mark(false, x, y); sndCross(); setTimeout(sndBoing, 330); if(drag.d._it.scene) playClip('wrongSlot', 420); else playPhrase('no', 420);   // tractor part in the wrong place: «Не туда»
  drag.el.classList.add('shake');
  setTimeout(()=>goHome(true), 380);
}
function goHome(){
  hideLabel(400);
  const {el, d, home} = drag; drag.busy = true;
  el.classList.remove('shake'); el.classList.add('back');
  requestAnimationFrame(()=>place(el, home.x, home.y, home.w, home.h));
  setTimeout(()=>{ el.remove(); d.classList.remove('hidden'); drag = null; }, 420);
}

