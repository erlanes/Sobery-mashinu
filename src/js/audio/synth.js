// ---------- sound ----------
let ac = null;
function audio(){
  if(!ac){
    try{ if(navigator.audioSession) navigator.audioSession.type = 'playback'; }catch(e){}
    try{ ac = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){}
    if(ac){ try{ const b = ac.createBuffer(1,1,22050), s = ac.createBufferSource(); s.buffer=b; s.connect(ac.destination); s.start(0); }catch(e){} }
  }
  if(ac && ac.state!=='running') ac.resume();
  if(ac && !clipsLoading && typeof loadClips==='function') setTimeout(loadClips,0);
  return ac;
}
['pointerdown','touchend','click'].forEach(ev=>addEventListener(ev, audio, {capture:true, passive:true}));
let noiseBuf = null;
function noise(t0, dur, vol=.2, freq=1500, q=1, type='bandpass'){
  const c = audio(); if(!c) return;
  if(!noiseBuf){ noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  const t = c.currentTime + t0;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+0.004); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  s.connect(f).connect(g).connect(c.destination); s.start(t, Math.random()*.5); s.stop(t+dur+.02);
}
function tone(f, t0, dur, type='sine', vol=.25, f2){
  const c = audio(); if(!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, c.currentTime+t0);
  if(f2) o.frequency.exponentialRampToValueAtTime(f2, c.currentTime+t0+dur);
  g.gain.setValueAtTime(0.0001, c.currentTime+t0);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime+t0+0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime+t0+dur);
  o.connect(g).connect(c.destination); o.start(c.currentTime+t0); o.stop(c.currentTime+t0+dur+.05);
}
// pick up: soft bubbly pop
const sndPick  = () => { tone(420,0,.09,'sine',.22,980); noise(0,.03,.06,3000,2); };
// part snaps in: wooden clunk
const sndSnap  = () => { tone(190,0,.14,'sine',.35,70); noise(0,.06,.25,900,1.5); noise(.05,.04,.12,2200,3); };
// green check: bright ding
const sndDing  = () => { tone(1319,0,.7,'sine',.22); tone(1976,0,.5,'sine',.08); tone(2637,.01,.3,'triangle',.04); };
// red cross: gentle two-note "uh-oh"
const sndCross = () => { tone(494,0,.16,'triangle',.18); tone(392,.17,.26,'triangle',.18); };
// wrong part returns: soft boing
const sndBoing = () => { const c=audio(); if(!c) return; const o=c.createOscillator(), g=c.createGain(), l=c.createOscillator(), lg=c.createGain();
  const t=c.currentTime; o.type='sine'; o.frequency.setValueAtTime(260,t); o.frequency.exponentialRampToValueAtTime(120,t+.45);
  l.frequency.value=14; lg.gain.value=25; l.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.22,t+.02); g.gain.exponentialRampToValueAtTime(.0001,t+.5);
  o.connect(g).connect(c.destination); o.start(t); l.start(t); o.stop(t+.55); l.stop(t+.55); };
// applause: many short filtered claps, swelling and fading
const sndApplause = (dur=3.2, k=1) => { const n = 140; for(let i=0;i<n;i++){ const t = Math.random()*dur; const env = Math.sin(Math.PI*Math.min(1,t/dur))**.6; noise(t, .05+Math.random()*.04, (.05+Math.random()*.08)*env*k, 900+Math.random()*1600, .8); } };
// tractor lands after a hop
const sndHop = (t=0) => { tone(150,t,.12,'sine',.25,60); };
const sndHonk  = (t=0) => { if(!t && playFx('honk', .8)) return; tone(392,t,.22,'square',.15); tone(392,t+.32,.35,'square',.15); };
// recorded effects; the synthesised sound plays if the recording is not ready yet
const sfx = (n, v=1, alt) => { if(!playFx(n, v) && alt) alt(); };
// a recorded sound that repeats until it is stopped (engine idling, water jet); all stop when the show ends
let loops = [];
const sfxLoop = (n, v=1) => { const s = playFx(n, v); if(!s) return ()=>{}; s.loop = true; loops.push(s); return ()=>{ fadeFx(s); loops = loops.filter(x=>x!==s); }; };
const stopLoops = () => { loops.forEach(fadeFx); loops = []; };
const sndWhoosh = () => sfx('whoosh', .8, ()=>noise(0, .3, .12, 900, 1));
const sndWin   = () => { [523,659,784,1047].forEach((f,i)=>tone(f,i*.12,.25,'triangle',.18)); sndApplause(3.6, .55); for(let i=0;i<6;i++) sndHop(.62+i*.7); };

