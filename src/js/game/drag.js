// ---------- drag ----------
let drag = null;
function sceneSize(it){
  const r = stage.getBoundingClientRect();
  if(it.scene){ const b = T.slots[it.scene].bbox, s = r.width/T.view[2]; return [(b[2]+2*pad)*s, (b[3]+2*pad)*s]; }
  const s = Math.max(r.width*.28, 90); return [s,s];
}
