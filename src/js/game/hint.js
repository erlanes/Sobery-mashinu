// ---------- hint: «Попробуй ещё!» when the little one waits a long time ----------
let idleT = 0, idleN = 0;
function poke(){ clearTimeout(idleT); idleT = setTimeout(idleHint, idleN ? 25000 : 15000); }
function idleHint(){
  if(stage.classList.contains('done') || !overlay.classList.contains('hide') || document.hidden) return;
  if(drag){ poke(); return; }
  playClip('hint'); idleN++;
  Object.keys(SLOTS).forEach(k=>{ if(!filled[k] && ghostEls[k]){ const g=ghostEls[k]; g.style.animation='glow .4s ease-in-out 6'; setTimeout(()=>g.style.animation='',2600); } });
  if(idleN < 4) poke();
}
addEventListener('pointerdown', ()=>{ if(overlay.classList.contains('hide')) poke(); }, {capture:true, passive:true});

