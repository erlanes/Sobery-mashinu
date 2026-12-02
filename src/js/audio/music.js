// ---------- background music (dad's song intro, looped seamlessly, kept quiet) ----------
// dad's songs: the instrumental intro of each is looped seamlessly; every ~90 s it crossfades to the next song
const MUSICS = __MUSICS__;   // [{d: base64 mp3, loop: seconds}] — each file has 0.3 s of lead-in before the loop
const MUSIC_VOL = 0.13, MUSIC_DUCK = 0.04, SONG_SEC = 40;
let musicNext = 0;
function pickNext(){ if(MUSICS.length < 2) return 0; let n; do { n = rnd(MUSICS.length); } while(n === musicIdx); return n; }
let musicGain = null, musicSrc = null, musicLoading = false, musicOn = true, duckT = 0, musicIdx = 0, swapT = 0;
try{ musicOn = localStorage.getItem('music') !== 'off'; }catch(e){}
const musicBufs = [];
function decodeMusic(cb, idx = musicIdx){
  const c = audio(); if(!c) return; if(musicBufs[idx]){ if(cb) cb(musicBufs[idx]); return; }
  try{ const bin = atob(MUSICS[idx].d), u = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    const pr = c.decodeAudioData(u.buffer, b=>{ musicBufs[idx] = b; if(cb) cb(b); }, ()=>{}); if(pr && pr.catch) pr.catch(()=>{}); }catch(e){}
}
function startMusic(force, fadeSec=1.5){
  const c = audio(); if(!c || musicSrc || musicLoading || !musicOn) return;
  if(!force && !introDone && !intro.classList.contains('hide')) return;
  musicLoading = true;
  decodeMusic(buf=>{ musicLoading = false; playMusicBuf(buf, fadeSec); });
  setTimeout(()=>{ musicLoading = false; }, 4000);
}
function playMusicBuf(buf, fadeSec=1.5){
  const c = audio(); if(!c || !musicOn || musicSrc) return;
  const lp = MUSICS[musicIdx].loop;
  musicGain = c.createGain(); musicGain.gain.setValueAtTime(0.0001, c.currentTime); musicGain.gain.exponentialRampToValueAtTime(MUSIC_VOL, c.currentTime+fadeSec);
  musicGain.connect(c.destination);
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = 0.3; src.loopEnd = 0.3 + lp;
  src.connect(musicGain); src.start(c.currentTime+0.02, 0.3); musicSrc = src;
  clearTimeout(swapT); swapT = setTimeout(nextSong, SONG_SEC*1000);
  musicNext = pickNext(); decodeMusic(null, musicNext);   // a random different song, ready in advance
}
function nextSong(){
  if(!musicSrc || !musicOn || MUSICS.length < 2) return;
  const c = audio(), old = musicSrc, og = musicGain, nx = musicNext;
  decodeMusic(buf=>{
    if(musicSrc !== old) return;
    try{ og.gain.cancelScheduledValues(c.currentTime); og.gain.setValueAtTime(og.gain.value, c.currentTime); og.gain.linearRampToValueAtTime(0.0001, c.currentTime+3); old.stop(c.currentTime+3.2); }catch(e){}
    musicSrc = null; musicIdx = nx; playMusicBuf(buf, 3);
  }, nx);
}
function stopMusic(){
  clearTimeout(swapT);
  if(!musicSrc) return; const c = audio(), s = musicSrc, g = musicGain; musicSrc = null;
  try{ g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0.0001, c.currentTime, .15); s.stop(c.currentTime+.8); }catch(e){}
}
// quieter while dad's voice plays, so every word is clear
function duck(sec){
  if(!musicGain || !ac) return; const t = ac.currentTime, g = musicGain.gain;
  clearTimeout(duckT); g.cancelScheduledValues(t); g.setTargetAtTime(MUSIC_DUCK, t, .05);
  duckT = setTimeout(()=>{ if(musicGain) musicGain.gain.setTargetAtTime(MUSIC_VOL, ac.currentTime, .4); }, (sec+.25)*1000);
}
const muteBtn = document.getElementById('mute');
const NOTE = '<svg viewBox="0 0 100 100"><path d="M38 72 V22 L80 14 V62" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><circle cx="28" cy="74" r="13" fill="#fff"/><circle cx="70" cy="66" r="13" fill="#fff"/>';
function drawMute(){ muteBtn.innerHTML = NOTE + (musicOn ? '' : '<path d="M14 14 L88 88" stroke="#ff5252" stroke-width="10" stroke-linecap="round"/>') + '</svg>'; }
muteBtn.addEventListener('click', e=>{ e.stopPropagation(); musicOn = !musicOn; try{ localStorage.setItem('music', musicOn?'on':'off'); }catch(_){} drawMute(); if(musicOn) startMusic(); else stopMusic(); });
drawMute();
document.addEventListener('visibilitychange', ()=>{ if(!ac) return; if(document.hidden) ac.suspend(); else ac.resume(); });

