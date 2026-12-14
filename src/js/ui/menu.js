// ---------- menu: a big picture card for every machine; built ones get a star ----------
const homeBtn = document.getElementById('home');
const starSvg = (fill, on) => '<svg class="star" viewBox="0 0 100 100" style="opacity:'+(on?1:.55)+'"><path d="M50 6 L62 36 L94 38 L69 58 L77 90 L50 72 L23 90 L31 58 L6 38 L38 36 Z" fill="'+(on?fill:'rgba(255,255,255,.35)')+'" stroke="'+(on?'#fff':'rgba(80,90,100,.45)')+'" stroke-width="6" stroke-linejoin="round"/></svg>';
// two stars per card: green = built on «Лёгкий», orange = built on «Нормальный»
const starsFor = n => { const e = builtBy.easy.includes(n), m = builtBy.normal.includes(n); return (e||m) ? '<div class="stars">'+starSvg('#43a047', e)+starSvg('#fb8c00', m)+'</div>' : ''; };
let builtBy = {easy:[], normal:[]};   // stars are kept separately for each difficulty
try{ builtBy = Object.assign(builtBy, JSON.parse(localStorage.getItem('builtBy') || '{}'));
  const old = localStorage.getItem('built'); if(old && !localStorage.getItem('builtBy')){ builtBy.normal = JSON.parse(old); localStorage.setItem('builtBy', JSON.stringify(builtBy)); } }catch(e){}
function curBuilt(){ return builtBy[easyMode ? 'easy' : 'normal']; }
function saveBuilt(){ try{ localStorage.setItem('builtBy', JSON.stringify(builtBy)); }catch(e){} }
function markBuilt(n){ const b = curBuilt(); if(!b.includes(n)){ b.push(n); saveBuilt(); } drawMenu(); }
const resetEl = document.getElementById('reset');
resetEl.addEventListener('click', e=>{
  e.stopPropagation(); const r = e.target.dataset.r;
  if(r === 'yes'){ builtBy = {easy:[], normal:[]}; saveBuilt(); drawMenu(); resetEl.classList.remove('asking'); }
  else if(r === 'no') resetEl.classList.remove('asking');
  else { resetEl.classList.add('asking'); clearTimeout(resetEl._t); resetEl._t = setTimeout(()=>resetEl.classList.remove('asking'), 6000); }
});
function drawMenu(){
  levelsEl.innerHTML='';
  LEVELS.forEach((l,n)=>{
    const done = curBuilt().includes(n);
    const b = document.createElement('button'); b.className='lvl'+(done?' built':''); b.setAttribute('aria-label', l.title);
    b.innerHTML = '<img src="'+finalSrc(n)+'" alt="">' + starsFor(n);
    b.addEventListener('click', ()=>{ audio(); sndPick(); lv = n; newGame(); startLevel(); });
    levelsEl.appendChild(b);
  });
}
function showMenu(){
  if(drag){ try{ drag.el.remove(); drag.d.classList.remove('hidden'); }catch(e){} drag = null; }
  clearPend(); clearTimeout(idleT); clearTimeout(voiceTimer); try{ if(voiceSrc) voiceSrc.stop(); }catch(e){}
  winTs.forEach(clearTimeout); winTs = []; stopDrive(); confOn = false; overlay.classList.remove('win'); overlay.classList.add('menu'); overlay.classList.remove('hide'); overlay.style.background='';
  homeBtn.classList.add('hide');
}
homeBtn.addEventListener('click', e=>{ e.stopPropagation(); audio(); sndPick(); showMenu(); });
const _startLevel = startLevel;
startLevel = function(){ _startLevel(); homeBtn.classList.remove('hide'); };
function drawModes(){ document.querySelectorAll('.mode').forEach(b=>b.classList.toggle('on', (b.dataset.m==='easy')===easyMode)); overlay.classList.toggle('easy', easyMode); drawMenu(); }
document.querySelectorAll('.mode').forEach(b=>b.addEventListener('click', e=>{ e.stopPropagation(); audio(); sndPick(); easyMode = b.dataset.m==='easy'; try{ localStorage.setItem('mode', easyMode?'easy':'normal'); }catch(_){} if(!placedByKid()) newGame(); drawModes(); }));   // nothing built yet: set the machine up for the new mode (engine ready or not, wrong parts)
drawModes();
// voice: dad's or the son's recordings (a phrase the son has not recorded is said by dad); a tap says «Молодец» in it
function drawVoices(){ document.querySelectorAll('.vc').forEach(b=>b.classList.toggle('on', b.dataset.v===voiceSet)); }
document.querySelectorAll('.vc').forEach(b=>b.addEventListener('click', e=>{ e.stopPropagation(); audio(); loadClips(); voiceSet = b.dataset.v==='kid' ? 'kid' : 'dad';
  try{ localStorage.setItem('voice', voiceSet); }catch(_){} drawVoices(); playPhrase('good', 150); }));
drawVoices();
// «Нажимай» when the menu waits a long time for a tap (twice at most; only the son has recorded it)
let pressT = 0, pressN = 0;
const menuWaits = () => overlay.classList.contains('menu') && !overlay.classList.contains('hide');
function waitPress(){
  clearTimeout(pressT); if(pressN >= 2 || !menuWaits()) return;
  pressT = setTimeout(()=>{
    if(!menuWaits()) return;
    if(!introDone || document.hidden){ waitPress(); return; }   // the intro is still on: wait for the menu itself
    playClip('press'); pressN++; waitPress();
  }, pressN ? 25000 : 10000);
}
addEventListener('pointerdown', ()=>waitPress(), {capture:true, passive:true});
const _showMenu = showMenu;
showMenu = function(){ _showMenu(); pressN = 0; waitPress(); };
const _endIntro = endIntro;   // the wait starts when the menu is seen, not at the tap that started the intro
endIntro = function(){ const first = !introDone; _endIntro(); if(first){ pressN = 0; waitPress(); } };
drawMenu();
newGame();
showMenu();
