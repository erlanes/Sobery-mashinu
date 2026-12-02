// ---------- sound effects from recordings (engine roar, intro) ----------
const FX = __FX__; const fxBuf = {}; let fxLoading = false;
function loadFx(cb){
  const c = audio(); if(!c) return;
  for(const n in FX){ if(fxBuf[n]) continue;
    try{ const bin = atob(FX[n]), u = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
      const pr = c.decodeAudioData(u.buffer, b=>{ fxBuf[n]=b; if(cb) cb(n); }, ()=>{}); if(pr && pr.catch) pr.catch(()=>{}); }catch(e){} }
}
function playFx(n, vol=1){
  const c = audio(), b = fxBuf[n]; if(!c || !b) return null;
  const s = c.createBufferSource(), g = c.createGain(); g.gain.value = vol; s.buffer = b; s.connect(g).connect(c.destination); s.start(c.currentTime+0.02); s._g = g; return s;
}
function fadeFx(s){ if(!s || !ac) return; try{ s._g.gain.setTargetAtTime(0.0001, ac.currentTime, .12); s.stop(ac.currentTime+.6); }catch(e){} }

