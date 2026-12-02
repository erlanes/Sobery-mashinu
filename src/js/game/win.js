// ---------- win ----------
const cv = document.getElementById('confetti'), cx2 = cv.getContext('2d');
let conf = [], confOn = false;
function confetti(){
  cv.width = cv.clientWidth*devicePixelRatio; cv.height = cv.clientHeight*devicePixelRatio;
  const cols = ['#e53935','#fdd835','#43a047','#1e88e5','#fb8c00','#8e24aa'];
  conf = Array.from({length:160}, ()=>({x:Math.random()*cv.width, y:-Math.random()*cv.height*.6, vx:(Math.random()-.5)*4, vy:2+Math.random()*4, s:(6+Math.random()*8)*devicePixelRatio, r:Math.random()*6, vr:(Math.random()-.5)*.3, c:cols[Math.floor(Math.random()*cols.length)]}));
  const t0 = performance.now(); confOn = true;
  (function step(t){
    cx2.clearRect(0,0,cv.width,cv.height);
    conf.forEach(p=>{ p.x+=p.vx; p.y+=p.vy*devicePixelRatio; p.r+=p.vr; cx2.save(); cx2.translate(p.x,p.y); cx2.rotate(p.r); cx2.fillStyle=p.c; cx2.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); cx2.restore(); });
    if(t-t0 < 5000 && confOn) requestAnimationFrame(step); else cx2.clearRect(0,0,cv.width,cv.height);
  })(t0);
}
const REPLAY = '<svg viewBox="0 0 100 100"><path d="M70 30 A28 28 0 1 0 78 55" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M58 22 L80 26 L74 48 Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg>';
const PLAY = '<svg viewBox="0 0 100 100"><path d="M32 18 L84 50 L32 82 Z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/></svg>';
const ARROW = '<svg viewBox="0 0 100 100"><path d="M18 50 H70 M50 26 L76 50 L50 74" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const finalSrc = n => (LEVELS[n].T.final.match(/href="([^"]+)"/)||[])[1];
let winTs = [];
function win(){
  markBuilt(lv); const myLv = lv;
  playPhrase('win1', 600); winTs.push(setTimeout(()=>{ showLabel('Урра! Получилось!'); labelEl.classList.add('win'); }, 600), setTimeout(()=>playPhrase('win2'), 2700));
  if(L.spray) winTs.push(setTimeout(()=>spray(1500), 2700+1700));
  showFinal(); tray.classList.add("won"); sndWin(); confetti();
  winTs.push(setTimeout(()=>{
    playBtn.innerHTML = REPLAY;
    const nx = (lv+1) % LEVELS.length;
    nextBtn.innerHTML = '<img src="'+finalSrc(nx)+'" alt="">'+ARROW;
    overlay.classList.remove('menu'); overlay.classList.add('win'); overlay.classList.remove('hide'); overlay.style.background='transparent';
    canDrive = true; scheduleHand(1200);
  }, 4500));
}

