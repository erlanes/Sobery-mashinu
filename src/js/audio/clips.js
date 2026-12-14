// ---------- part names: on-screen label + (later) recorded voice ----------
const VOICE = {   // part id -> clip (recorded by dad); both wheels share one clip
  rear:'wheelBig', front:'wheelSmall', cab:'cab', hood:'hood', eyes:'eyes', pipe:'pipe', backhoe:'backhoe',
  tail:'tail', propeller:'propeller', sail:'sail', anchor:'anchor', battery:'battery', brush:'brush', spring:'spring', track:'track',
  wheel1:'wheel', wheel2:'wheel', tcab:'cab', body:'body',
  drum:'drum', rwheel:'wheel', rcab:'cab', win:'glass', brk:'holder',
  rdome:'cab', rbody:'hull', rfin1:'rfinL', rdoor2:'rdoorR',   // rocket: the dome is «Кабина»; rfinR, rdoorL not recorded yet
  tank:'tank', bow:'bow', noz1:'noz', noz2:'noz',
  swheel1:'wheel', swheel2:'wheel', shock1:'spring', shock2:'spring', swin:'glass',
  sframe:'frame', exh:'exh', shark:'shark', fin:'fin', pec:'fin', stail:'tailF', bframe:'frame', horns:'horns', gate:'gate', sticker:'sticker', dframe:'frame', dexh:'exh', ear:'ear', dtail:'tailF',
  bwheel1:'wheel', bwheel2:'wheel', bshock1:'spring', bshock2:'spring', bwin:'glass', bbody:'body',
  dwheel1:'wheel', dwheel2:'wheel', dshock1:'spring', dshock2:'spring', dwin:'glass', dbody:'body', twin:'glass',
  skis:'skis', handlebar:'handlebar', seat:'seat', wing:'wing', jerrycan:'jerrycan', winch:'winch',
  hose:'hose', lightbar:'lightbar', headlight:'headlight', muffler:'muffler', motor:'motor', bumper:'bumper',
  engine:'motor'   // the car engine under the hood / cab (tractor, truck, water truck, roller); `motor` is the wrong boat motor
};
const CLIPS = __CLIPS__;           // dad's voice: clip name -> base64 mp3
const KID_CLIPS = __KIDCLIPS__;    // the son's voice, same clip names; a phrase he has not recorded is said by dad
const VOICES = {dad: CLIPS, kid: KID_CLIPS};
let voiceSet = 'dad'; try{ if(localStorage.getItem('voice') === 'kid') voiceSet = 'kid'; }catch(e){}
const clipBuf = {}; let clipsLoading = false;   // decoded buffers by take key, e.g. 'kid:wheel_2'
function loadClips(){
  const c = audio(); if(!c || clipsLoading) return; clipsLoading = true;
  for(const v in VOICES) for(const name in VOICES[v]){
    try{
      const bin = atob(VOICES[v][name]), u = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
      const done = b => { clipBuf[v+':'+name] = b; };
      const p = c.decodeAudioData(u.buffer, done, ()=>{}); if(p && p.catch) p.catch(()=>{});
    }catch(e){}
  }
}
// the recorded takes of a clip in the chosen voice: name, name_2, name_3… (dad's when the son has none)
function takes(n){
  const v = voiceSet === 'kid' && KID_CLIPS[n] ? 'kid' : CLIPS[n] ? 'dad' : null; if(!v) return [];
  const S = VOICES[v], out = [v+':'+n]; for(let i=2; S[n+'_'+i]; i++) out.push(v+':'+n+'_'+i); return out;
}
// dad's phrases: one is picked at random each time
const PHRASES = { good:['good1','good2','good3','good4','good5','good6','good7','good8','good9'], win1:['win1'] };
const hasClip = n => takes(n).length > 0;
let voiceSrc = null, voiceTimer = 0, lastPhrase = {}, lastTake = {};
function pickTake(n){   // a random take, not the same one twice in a row
  const t = takes(n); if(!t.length) return null;
  let k = t[rnd(t.length)]; if(t.length > 1 && k === lastTake[n]) k = t[(t.indexOf(k)+1) % t.length];
  return lastTake[n] = k;
}
const clipBufOf = n => clipBuf[lastTake[n] || takes(n)[0]];
function clipMs(n){   // how long a clip lasts (its last played take); before decoding, guessed from the 64 kbit/s file size
  const k = lastTake[n] || takes(n)[0]; if(!k) return 0;
  if(clipBuf[k]) return clipBuf[k].duration*1000;
  const [v, name] = k.split(':'); return atob(VOICES[v][name]).length*8/64;
}
function playClip(name, delay=0){
  const k = pickTake(name); if(!k) return false;
  playTake(k, delay); return true;
}
function playTake(k, delay=0, tries=0){
  clearTimeout(voiceTimer);
  voiceTimer = setTimeout(()=>{
    const c = audio(), b = clipBuf[k]; if(!c) return;
    if(!b){ if(tries < 15) playTake(k, 120, tries+1); return; }   // still decoding (first tap)
    try{ if(voiceSrc) voiceSrc.stop(); }catch(e){}
    const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(c.currentTime + 0.02); voiceSrc = s;
  }, delay);
}
// a wheel when a wheel of the same kind is already on (truck, water truck, monster trucks): «Ещё одно колесо» (dad's voice only)
const anotherWheel = it => /wheel/.test(it.type) && Object.keys(filled).some(k => SLOTS[k] && SLOTS[k].type === it.type);
function labelFor(it){
  if(anotherWheel(it)) return 'Ещё одно колесо';
  return it.name;
}
function playVoice(id, delay=0){
  const it = L.parts.find(p => p.id === id);
  if(it && anotherWheel(it) && voiceSet !== 'kid' && hasClip('wheel2')) return playClip('wheel2', delay);   // the son just says «Колесо» again
  if(VOICE[id]) playClip(VOICE[id], delay);
}
// a part that has to wait for another one: «Сначала поставь раму» (by the type of the part it waits for)
const FIRST = {hood:'firstHood', cab:'firstCab', frame:'firstFrame', bframe:'firstFrame', dframe:'firstFrame',
               bbody:'firstBody', dbody:'firstBody', shark:'firstShark', rbody:'firstHull', engine:'firstMotor'};
function blockedBy(it){   // the slot this part is waiting for, if every free place for it waits for that slot
  let pre = null;
  for(const k in SLOTS){
    if(filled[k] || SLOTS[k].type !== it.type) continue;
    const a = SLOTS[k].after; if(!a || filled[a]) return null; pre = pre || a;
  }
  return pre;
}
function sayFirst(k){
  showLabel('Сначала: ' + SLOTS[k].name);
  playClip(FIRST[SLOTS[k].type], 150);
}
function playPhrase(kind, delay=0){
  let list = (L.phrases[kind] || PHRASES[kind] || []).filter(hasClip); if(!list.length) return false;
  const own = list.filter(n => voiceSet === 'kid' && KID_CLIPS[n]); if(own.length) list = own;   // the son's phrases only, not mixed with dad's
  let n = list[rnd(list.length)];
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
