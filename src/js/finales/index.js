const ACTS = {roller:actRoller, shark:actSharkSea, bull:actBull, tractor:actTractor, truck:actTruck, water:actWater, dog:actDog, rocket:actRocket};
function act(){
  if(!canDrive || driving || !stage.classList.contains('done')) return;
  const f = ACTS[L.act]; if(f) f(); else drive();
}
let driveStart = null;
stage.addEventListener('pointerdown', e=>{ if(canDrive){ driveStart = {x:e.clientX, y:e.clientY}; act(); } });
function stopDrive(){ stopSpray(); stopLoops(); actTok++; bgPan(0); bgRise(0); bgTidy(); if(actSpin) actSpin(); actSpin = null; fxl.innerHTML = ''; stage.style.transform = ''; delete stage._tx; delete stage._flip; delete stage._pan; fxl.style.zIndex = ''; fxf.innerHTML = ''; topEl.style.overflow = ''; if(window._actRig) _actRig.done(); stage.style.opacity = ''; canDrive = false; driving = false; if(camK < 1) camZoom(1, 0); hideHand(); stage.getAnimations().forEach(a=>a.cancel()); const sv = stage.querySelector('svg'); if(sv) sv.getAnimations().forEach(a=>a.cancel()); }

