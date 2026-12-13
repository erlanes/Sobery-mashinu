// ---------- part names: on-screen label + (later) recorded voice ----------
const VOICE = {   // part id -> clip (recorded by dad); both wheels share one clip
  rear:'wheelBig', front:'wheelSmall', cab:'cab', hood:'hood', eyes:'eyes', pipe:'pipe', backhoe:'backhoe',
  tail:'tail', propeller:'propeller', sail:'sail', anchor:'anchor', battery:'battery', brush:'brush', spring:'spring', track:'track',
  wheel1:'wheel', wheel2:'wheel', tcab:'cab', body:'body',
  drum:'drum', rwheel:'wheel', rcab:'cab', win:'glass', brk:'holder',
  rdome:'cab',   // rocket: the dome is called «Кабина»; the other rocket parts have no recordings yet
  tank:'tank', bow:'bow', noz1:'noz', noz2:'noz',
  swheel1:'wheel', swheel2:'wheel', shock1:'spring', shock2:'spring', swin:'glass',
  sframe:'frame', exh:'exh', shark:'shark', fin:'fin', pec:'fin', stail:'tailF', bframe:'frame', horns:'horns', gate:'gate', sticker:'sticker', dframe:'frame', dexh:'exh', ear:'ear', dtail:'tailF',
  bwheel1:'wheel', bwheel2:'wheel', bshock1:'spring', bshock2:'spring', bwin:'glass', bbody:'body',
  dwheel1:'wheel', dwheel2:'wheel', dshock1:'spring', dshock2:'spring', dwin:'glass', dbody:'body', twin:'glass',
  skis:'skis', handlebar:'handlebar', seat:'seat', wing:'wing', jerrycan:'jerrycan', winch:'winch',
  hose:'hose', lightbar:'lightbar', headlight:'headlight', muffler:'muffler', motor:'motor', bumper:'bumper'
};
const CLIPS = __CLIPS__;   // clip name -> base64 mp3
const clipBuf = {}; let clipsLoading = false;
function loadClips(){
  const c = audio(); if(!c || clipsLoading) return; clipsLoading = true;
  for(const name in CLIPS){
    try{
      const bin = atob(CLIPS[name]), u = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
      const done = b => { clipBuf[name] = b; };
      const p = c.decodeAudioData(u.buffer, done, ()=>{}); if(p && p.catch) p.catch(()=>{});
    }catch(e){}
  }
}
// dad's phrases: one is picked at random each time
const PHRASES = { good:['good1','good2','good3','good4','good5','good6','good7','good8','good9'], win1:['win1'] };
const hasClip = n => !!CLIPS[n];
let voiceSrc = null, voiceTimer = 0, lastPhrase = {};
function playClip(name, delay=0, tries=0){
  if(!hasClip(name)) return false;
  clearTimeout(voiceTimer);
  voiceTimer = setTimeout(()=>{
    const c = audio(), b = clipBuf[name]; if(!c) return;
    if(!b){ if(tries < 15) playClip(name, 120, tries+1); return; }   // still decoding (first tap)
    try{ if(voiceSrc) voiceSrc.stop(); }catch(e){}
    const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(c.currentTime + 0.02); voiceSrc = s;
  }, delay);
  return true;
}
function labelFor(it){
  if(/^wheel[12]$/.test(it.id) && (filled.wheelR || filled.wheelF)) return 'Ещё одно колесо';
  return it.name;
}
function playVoice(id, delay=0){
  // second wheel of the truck: «Ещё одно колесо»
  if(/^wheel[12]$/.test(id) && (filled.wheelR || filled.wheelF) && hasClip('wheel2')) return playClip('wheel2', delay);
  if(VOICE[id]) playClip(VOICE[id], delay);
}
function playPhrase(kind, delay=0){
  const list = (L.phrases[kind] || PHRASES[kind] || []).filter(hasClip); if(!list.length) return false; let n = list[rnd(list.length)];
  if(list.length > 1 && n === lastPhrase[kind]) n = list[(list.indexOf(n)+1) % list.length];   // no repeats in a row
  lastPhrase[kind] = n; return playClip(n, delay);
}
const labelEl = document.getElementById('label'); let labelT = 0;
function showLabel(text){
  clearTimeout(labelT); labelEl.textContent = text;
  labelEl.style.fontSize=''; const fs=parseFloat(getComputedStyle(labelEl).fontSize), need=text.length*fs*.66, room=topEl.clientWidth-140; if(need>room) labelEl.style.fontSize=(fs*room/need)+'px';
  labelEl.classList.remove('show','hide'); void labelEl.offsetWidth; labelEl.classList.add('show');
}
function hideLabel(delay=700){
  clearTimeout(labelT);
  labelT = setTimeout(()=>{ labelEl.classList.remove('show'); labelEl.classList.add('hide'); }, delay);
}
let pending = null, mscroll = null;
