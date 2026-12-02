// ---------- after the win: tap or swipe the machine and it drives away with a honk ----------
let canDrive = false, driving = false, handT = 0;
const hand = document.getElementById('hand');
function scheduleHand(ms=4000){ clearTimeout(handT); handT = setTimeout(()=>{
  if(!canDrive || driving || !stage.classList.contains('done')) return;
  const r = stage.getBoundingClientRect(); hand.style.left = (r.left + r.width*.25)+'px'; hand.style.top = (r.top + r.height*.45)+'px'; hand.classList.add('on');
}, ms); }
function hideHand(){ clearTimeout(handT); hand.classList.remove('on'); }
function sndEngine(dur=1.7){
  const c = audio(); if(!c) return; const t = c.currentTime;
  const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
  o.type='sawtooth'; o.frequency.setValueAtTime(55,t); o.frequency.linearRampToValueAtTime(120,t+dur*.7);
  l.frequency.value = 18; lg.gain.value = 10; l.connect(lg).connect(o.frequency);
  f.type='lowpass'; f.frequency.value = 500;
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.18,t+.15); g.gain.setValueAtTime(.18,t+dur*.6); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(f).connect(g).connect(c.destination); o.start(t); l.start(t); o.stop(t+dur+.05); l.stop(t+dur+.05);
}
function puff(){
  const r = stage.getBoundingClientRect(), p = document.createElement('div'), sz = Math.max(14, r.height*.08);
  p.className='puff'; Object.assign(p.style,{width:sz+'px',height:sz+'px',left:(r.left + r.width*.02 - sz/2)+'px',top:(r.top + r.height*.72 - sz/2)+'px'});
  document.body.appendChild(p);
  p.animate([{transform:'translate(0,0) scale(.5)',opacity:.9},{transform:`translate(${-sz*2.5}px,${-sz*1.5}px) scale(2.2)`,opacity:0}],{duration:800,easing:'ease-out'}).onfinish=()=>p.remove();
}
// smoke from the blue tractor's exhaust pipe: little clouds rise, drift back, grow and fade
const PUFFS = __PUFFS__;
const puffImgs = PUFFS.map(src=>{ const i = new Image(); i.src = src; return i; });
function smokePuff(svg, TT, pt){
  const r = svg.getBoundingClientRect(), v = TT.view;
  if(!r.width) return;
  const x = r.left + (pt[0]-v[0]) / v[2] * r.width, y = r.top + (pt[1]-v[1]) / v[3] * r.height;
  const img = puffImgs[rnd(puffImgs.length)], sz = Math.max(18, r.width * (.06 + Math.random()*.04));
  const el = img.cloneNode(); el.className = 'smoke';
  Object.assign(el.style, {position:'fixed', left:(x - sz/2)+'px', top:(y - sz*.55)+'px', width:sz+'px', zIndex:150, pointerEvents:'none'});
  document.body.appendChild(el);
  const dx = -r.width * (.10 + Math.random()*.07), dy = -r.height * (.13 + Math.random()*.08);
  el.animate([{transform:'translate(0,0) scale(.45)', opacity:.95},{transform:`translate(${dx*.4}px,${dy*.5}px) scale(1)`, opacity:.85, offset:.4},{transform:`translate(${dx}px,${dy}px) scale(1.7)`, opacity:0}],
    {duration:1400 + Math.random()*400, easing:'linear'}).onfinish = ()=>el.remove();
}
function drive(){
  if(!canDrive || driving || !stage.classList.contains('done')) return;
  driving = true; hideHand(); audio();
  setTimeout(()=>{ if(!playFx('engine', .9)) sndEngine(1.8); }, 250);
  const r = stage.getBoundingClientRect(), out = innerWidth - r.left + 30, back = r.right + 30;
  const svg = stage.querySelector('svg');
  const bob = svg.animate([{transform:'translateY(0)'},{transform:'translateY(-1.5%)'},{transform:'translateY(0)'}],{duration:180,iterations:Infinity});
  const pf = L.pipe ? setInterval(()=>smokePuff(svg, T, L.pipe), 150) : setInterval(puff, 110); const stopSpin = spinWhile(stage, svg, T); if(L.spray) spray(2000);
  const a = stage.animate([{transform:'translateX(0) rotate(0deg)'},{transform:'translateX(-4%) rotate(2deg)',offset:.15},{transform:`translateX(${out}px) rotate(-1deg)`}],
    {duration:1900, delay:250, easing:'cubic-bezier(.55,0,.85,.55)', fill:'forwards'});
  a.onfinish = ()=>{
    clearInterval(pf);
    const b = stage.animate([{transform:`translateX(${-back}px)`},{transform:'translateX(3%)',offset:.85},{transform:'translateX(0)'}],{duration:1500, easing:'cubic-bezier(.2,.8,.3,1)', fill:'forwards'});
    if(!playFx('engine', .6)) sndEngine(1.2);
    const pf2 = L.pipe ? setInterval(()=>smokePuff(svg, T, L.pipe), 170) : 0;
    b.onfinish = ()=>{ clearInterval(pf2); stopSpin(); bob.cancel(); a.cancel(); b.cancel(); sndHonk(); driving = false; scheduleHand(5000); };
  };
}
