// ---------- start ----------
const overlay = document.getElementById('overlay'), playBtn = document.getElementById('play'), nextBtn = document.getElementById('next'), levelsEl = document.getElementById('levels');
function newGame(){
  clearTimeout(labelT); labelEl.classList.remove('show','win'); labelEl.classList.add('hide'); filled = {}; confOn = false; stage.classList.remove("done"); tray.classList.remove("won");
  stopDrive(); loadLevel(lv);
  buildTray(); layout(); tray.scrollLeft = 0; tray.scrollTop = 0;
}
let startLevel = function(){
  audio(); loadFx(); startMusic(); idleN = 0; poke(); overlay.classList.add('hide'); overlay.classList.remove('win');
  
  const intro = playPhrase('intro', 750), n = lastPhrase.intro;
  // the next phrase waits until the first one has been said to the end (it would cut it off)
  const len = !intro ? 0 : clipBuf[n] ? clipBuf[n].duration*1000 : atob(CLIPS[n]).length*8/64;   // 64 kbit/s recordings
  setTimeout(()=>{ if(!drag && !Object.keys(filled).length) (playPhrase('start') || playClip('intro2')); }, intro ? 750 + len + 350 : 900);   // level's own start phrase («Для начала поставь корпус ракеты»), else the common one
}
playBtn.innerHTML = PLAY;
playBtn.addEventListener('click', ()=>{ if(stage.classList.contains('done')) newGame(); startLevel(); });
nextBtn.addEventListener('click', ()=>{ lv = (lv+1) % LEVELS.length; newGame(); startLevel(); });
