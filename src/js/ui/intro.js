// ---------- intro: our blue tractor drives in, says hello and winks ----------
const intro = document.getElementById('intro');
(function buildIntro(){
  const T0 = LEVELS[0].T;
  intro.querySelector('.ibg').innerHTML = LEVELS[0].bg.replace('viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice"','viewBox="0 0 1200 1100" preserveAspectRatio="xMidYMid slice"')
    .replace('</svg>', '<rect y="790" width="1200" height="320" fill="#7cc44f"/>' + [[150,880,1],[420,960,.9],[700,870,.8],[880,1010,1],[1090,900,.9],[260,1050,.8],[600,1060,1],[1000,1080,.7]].map(([x,y,k])=>`<use href="#flower" transform="translate(${x} ${y}) scale(${k})"/>`).join('') + '</svg>');
  const lid = '<g class="lid"><ellipse cx="515" cy="177" rx="37" ry="35" fill="#16a7f2" stroke="#0b3a75" stroke-width="5"/><path d="M482 182 Q515 204 548 182" fill="none" stroke="#0b3a75" stroke-width="6" stroke-linecap="round"/></g>';
  intro.querySelector('.itr').innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+T0.view.join(' ')+'">'+T0.final.replace(' class="final"','')+spinSvg(T0,'')+lid+'</svg>';
  intro.querySelector('.ibtn').innerHTML = PLAY;
})();
let introSrc = null, introTs = [], introDone = false;
function endIntro(){
  if(introDone) return; introDone = true;
  introTs.forEach(clearTimeout); clearInterval(intro._sm); fadeFx(introSrc);
  intro.querySelector('.itr').getAnimations({subtree:true}).forEach(a=>a.cancel());
  intro.animate([{opacity:1},{opacity:0}],{duration:400}).onfinish = ()=>intro.classList.add('hide');
  startMusic();
}
function runIntro(){
  audio(); loadClips(); decodeMusic(); intro.classList.add('run');
  const go = ()=>{
    if(intro._started) return; intro._started = true;
    introSrc = playFx('intro');
    const tr = intro.querySelector('.itr'), sv = tr.querySelector('svg');
    tr.animate([{transform:'translateX(-150vw)'},{transform:'translateX(-50%)'}],{duration:2600, easing:'cubic-bezier(.25,.7,.35,1)', fill:'forwards'});
    const bob = sv.animate([{transform:'translateY(0)'},{transform:'translateY(-2%)'},{transform:'translateY(0)'}],{duration:200, iterations:13});
    const stopSpin = spinWhile(tr, sv, LEVELS[0].T); introTs.push(setTimeout(stopSpin, 2700));
    const sm = setInterval(()=>smokePuff(sv, LEVELS[0].T, LEVELS[0].pipe), 160); introTs.push(setTimeout(()=>clearInterval(sm), 3300)); intro._sm = sm;
    introTs.push(
      setTimeout(()=>sv.animate([{transform:'scale(1,1)'},{transform:'scale(1.04,.94)'},{transform:'scale(.98,1.03)'},{transform:'scale(1,1)'}],{duration:500, easing:'ease-out'}), 2650),
      setTimeout(()=>{ const l = sv.querySelector('.lid'); l.classList.remove('wink'); void l.getBBox(); l.classList.add('wink'); }, 6950),
      setTimeout(()=>startMusic(true, 1.6), 6500),
      setTimeout(()=>intro.querySelector('.ititle').classList.add('show'), 7300),
      setTimeout(endIntro, 8600));
  };
  if(fxBuf.intro) go(); else { loadFx(n=>{ if(n==='intro') go(); }); setTimeout(()=>{ if(!intro._started) go(); }, 1500); }
}
intro.querySelector('.ibtn').addEventListener('click', e=>{ e.stopPropagation(); runIntro(); });
intro.addEventListener('click', ()=>{ if(intro.classList.contains('run') && intro._started) endIntro(); });

