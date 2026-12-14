// ---------- DOM ----------
const stage = document.getElementById('stage'), topEl = document.getElementById('top'), tray = document.getElementById('tray');
function addImg(parent, src, cls){ const i = new Image(); i.src = src; i.className = cls; i.draggable = false; i.alt=''; parent.appendChild(i); return i; }
const SVGNS='http://www.w3.org/2000/svg';
const pad=0;
function partSrc(k){ return T.slots[k].png; }
topEl.insertAdjacentHTML('afterbegin', '<div id="bg"></div>');
let partEls={}, ghostEls={};
function loadLevel(n){
  lv = n; L = LEVELS[n]; T = L.T; SLOTS = L.slots; RATIO = T.view[2]/T.view[3]; if(typeof camZoom === 'function' && camK < 1) camZoom(1, 0);
  document.title = L.title; document.body.style.background = L.color;
  document.getElementById('bg').innerHTML = L.bgLoop ? loopBg(L.bg) : wideBg(L.bg);
  let html='';
  for(const [kind,k] of T.order){
    if(kind==='s') html += (L.hideUntil && L.hideUntil[k]) ? '<g id="hu_'+k+'" class="hu" style="display:none">'+T.static[k]+'</g>' : T.static[k];   // e.g. the rear fender waits for its wheel
    else html+='<g class="ghost" data-k="'+k+'">'+T.slots[k].ghost+'</g><g class="art" data-k="'+k+'">'+T.slots[k].art+'</g>';
  }
  stage.innerHTML='<svg xmlns="'+SVGNS+'" viewBox="'+T.view.join(' ')+'" width="100%" height="100%">'+html+T.final+spinSvg(T)+'</svg>';
  partEls={}; ghostEls={};
  stage.querySelectorAll('g.art').forEach(g=>partEls[g.dataset.k]=g);
  stage.querySelectorAll('g.ghost').forEach(g=>ghostEls[g.dataset.k]=g);
  for(const q in SLOTS) if(SLOTS[q].after && ghostEls[q]) ghostEls[q].style.display='none';
  // tray: this level's parts + a random set of parts from other machines
  const pool = easyMode ? [] : shuffle(L.wrong.slice()).slice(0, L.wrongN);
  ITEMS = L.parts.filter(p=>!(easyMode && p.easyReady)).map(p=>Object.assign({}, p, {img: partSrc(p.scene)}))
    .concat(WRONG_ALL.filter(w=>pool.includes(w.id)).map(w=>({id:w.id, type:'x', name:w.name, img:WIMG[w.id]})));
}

// easy mode: a part marked `easyReady` (the engine under the hood / cab) already stands on the machine, it is not in the tray
let preset = {};
function presetParts(){
  preset = {}; if(!easyMode) return;
  for(const p of L.parts){
    if(!p.easyReady) continue;
    const k = p.scene; filled[k] = preset[k] = true;
    partEls[k].classList.add('on'); ghostEls[k].classList.add('off');
    for(const q in SLOTS) if(SLOTS[q].after===k && ghostEls[q]) ghostEls[q].style.display='';
  }
}
const placedByKid = () => Object.keys(filled).filter(k => !preset[k]).length;

function layoutStage(){
  const W = topEl.clientWidth, H = topEl.clientHeight, pad = Math.min(W,H)*.05;
  const lab = document.getElementById('label');
  const reserve = lab ? parseFloat(getComputedStyle(lab).fontSize)*1.25 + lab.offsetTop + 6 : 0;  // keep the name label off the tractor
  const avH = H - reserve * (document.body.classList.contains('short') ? .55 : 1) - pad;
  const room = L.spray ? Math.max(0, Math.min(W*.18, 75 - (W-2*pad - avH*RATIO)/2)) : 0;   // water truck: leave space for the spray on the right
  let w = W-2*pad-room, h = w/RATIO; if(h > avH){ h = avH; w = h*RATIO; }
  const z = Math.max(1, Math.min(L.zoom || 1, (W - room - 8)/w)); w *= z; h *= z;   // the water truck is drawn smaller in its picture
  Object.assign(stage.style, {width:w+'px', height:h+'px', left:(W-w-room)/2+'px', top:Math.min(Math.max(reserve,(H-h-pad)*.92), H-h-4)+'px'});
}
let filled = {}, items = [];
function rnd(n){ try{ const u=new Uint32Array(1); crypto.getRandomValues(u); return u[0]%n; }catch(e){ return Math.floor(Math.random()*n); } }
function shuffle(a){
  for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; }
  // keep it mixed: at least one tractor part and one wrong part among the first three, wheels not side by side
  for(let tries=0; tries<50; tries++){
    if(typeof a[0]!=='object' || !a.some(x=>!x.scene)) break;
    const first=a.slice(0,3), okMix = first.some(x=>x.scene) && first.some(x=>!x.scene);
    let wheelsApart = true; for(let i=1;i<a.length;i++) if(/wheel/.test(a[i].type) && /wheel/.test(a[i-1].type)) wheelsApart=false;
    if(okMix && wheelsApart) break;
    for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; }
  }
  return a;
}

function buildTray(){
  tray.innerHTML=''; items = [];
  shuffle(ITEMS.slice()).forEach(it=>{
    const d = document.createElement('div'); d.className='item';
    const im = addImg(d, it.img, ''); if(it.tray){ im.style.maxWidth = im.style.maxHeight = (it.tray*100)+'%'; } d._it = it; tray.appendChild(d); items.push(d);
    d.addEventListener('pointerdown', e=>pend(e,d));
  });
  layoutTray();
}
function setShort(){ document.body.classList.toggle('short', innerWidth > innerHeight && innerHeight < 560); }
function layoutTray(){
  const s = document.body.classList.contains('short') ? Math.max(48, tray.clientHeight - 14) : Math.max(60, Math.min(tray.clientHeight-28, 160, (tray.clientWidth-20)/3.4));
  items.forEach(d=>{ d.style.width = d.style.height = s+'px'; });
}
function wideBg(svg){   // the scene plus its mirror image on both sides (without a second sun), for wide screens;
                    // a `<g class="solo">` (with no groups inside) is not repeated either: the rocket's launch tower
  const m = svg.match(/^(<svg[^>]*>)([\s\S]*)<\/svg>\s*$/); if(!m) return svg;
  const mir = m[2].replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/<g class="solo">[\s\S]*?<\/g>/g, '').replace(/<g transform="translate\([^)]*\)">\s*<g stroke="#ffd54f"[\s\S]*?<\/g>\s*<circle[^>]*\/>\s*<\/g>/, '');
  return m[1] + m[2] + '<g transform="translate(1 0) scale(-1 1)">' + mir + '</g><g transform="translate(2399 0) scale(-1 1)">' + mir + '</g></svg>';
}
// a background that repeats every BG_T units without seams (mirror, itself, mirror, …), for a camera that rides on and
// comes back to the very same picture (roller). Copies go layer by layer: each top-level element is followed by its own
// copies, so the grass of a copy never lies over the sky of the next one. The sun is not repeated in the mirrors.
// An element `g.far` (sky, sun, clouds) stays one group with its copies inside, so bgPan can hold it still.
const BG_T = 2398, BG_COPIES = [[1, -1], [2399, -1], [2398, 1], [4797, -1]];   // [shift, 1 = as is / -1 = mirrored]
function loopBg(svg){
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml'), root = doc.documentElement;
  if(root.nodeName !== 'svg' || doc.getElementsByTagName('parsererror').length) return wideBg(svg);
  const isSun = e => e.getAttribute('stroke') === '#ffd54f' || !!e.querySelector('[stroke="#ffd54f"]');
  const copy = (e, [tx, f]) => { const w = doc.createElementNS(SVGNS, 'g');
    w.setAttribute('transform', f < 0 ? `translate(${tx} 0) scale(-1 1)` : `translate(${tx} 0)`); w.appendChild(e.cloneNode(true)); return w; };
  const spread = (e, into) => { into.appendChild(e);
    for(const c of BG_COPIES) if(!(c[1] < 0 && isSun(e))) into.appendChild(copy(e, c)); };
  for(const e of [...root.children]){
    if(e.nodeName === 'defs') continue;
    if(e.nodeName === 'g' && e.classList.contains('far')){ const kids = [...e.children]; kids.forEach(k=>spread(k, e)); continue; }
    const next = e.nextSibling, tmp = doc.createElementNS(SVGNS, 'g'); spread(e, tmp);
    root.insertBefore(tmp, next); tmp.replaceWith(...tmp.childNodes);
  }
  return new XMLSerializer().serializeToString(root);
}
var bgOff = 0, bgOffY = 0;   // the background slid sideways / the camera risen during a show (its 1200x800 units; a finale sets them with bgPan / bgRise)
function fitBg(){   // wide screens: show the whole height of the scene and fill the sides with its mirror image
  const b = document.getElementById('bg'), sv = b && b.querySelector('svg'); if(!sv || !b.clientHeight) return;
  const a = b.clientWidth / b.clientHeight, w = Math.min(3600, 800*a), y = -bgOffY;
  sv.setAttribute('viewBox', a > 1.5 ? `${600 - w/2 + bgOff} ${y} ${w} 800` : `${bgOff} ${y} 1200 800`);
}
function layout(){ setShort(); fitBg(); layoutStage(); layoutTray(); }
document.addEventListener('touchmove', e=>{ if(drag) e.preventDefault(); }, {passive:false});
if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>layout());
addEventListener('resize', ()=>setTimeout(layout,50));

