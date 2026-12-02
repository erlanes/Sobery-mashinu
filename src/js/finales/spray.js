// ---------- water truck: the sprinklers spray drops that splash on the road ----------
const DROPS = __DROPS__;
const dropImg = {}; for(const k in DROPS) dropImg[k] = DROPS[k].map(src=>{ const i = new Image(); i.src = src; return i; });
const spCv = document.getElementById('spray'), spX = spCv.getContext('2d');
let parts = [], splashes = [], sprayUntil = 0, sprayLoop = false;
function svgToScreen(x, y){
  const r = stage.getBoundingClientRect(), v = T.view;
  return [r.left + (x - v[0]) / v[2] * r.width, r.top + (y - v[1]) / v[3] * r.height, r.width];
}
function spray(ms=1200){
  if(!L.spray) return;
  sprayUntil = Math.max(sprayUntil, performance.now() + ms);
  if(sprayLoop) return; sprayLoop = true;
  // size the canvas to the visible window (on iPhone Safari 100vh is taller than the window, which stretched the drops downward)
  spCv.width = spCv.clientWidth * devicePixelRatio; spCv.height = spCv.clientHeight * devicePixelRatio;
  let last = performance.now();
  (function f(){
    const now = performance.now(), dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now;
    const dpr = devicePixelRatio;
    if(now < sprayUntil && L.spray){
      L.spray.forEach(([x,y])=>{
        const [sx, sy, W] = svgToScreen(x, y);
        for(let n=0; n<(Math.random()<.7?1:0); n++){
          const kind = Math.random() < .55 ? 'long' : 'drop', img = dropImg[kind][rnd(3)];
          const sz = Math.max(kind==='long' ? 30 : 18, W * (kind==='long' ? .055 + Math.random()*.035 : .03 + Math.random()*.025));
          const U = Math.max(W, 420), g = U*1.3, vy = U*(-.6 + Math.random()*.45), h = Math.max(10, svgToScreen(0, L.ground)[1] + 6 - sy);
          const tl = (vy + Math.sqrt(vy*vy + 2*g*h)) / g, room = Math.max(60, innerWidth - sx - 10);
          const vx = Math.min(U*(.22 + Math.random()*.4), room*(.35 + Math.random()*.65)/tl);   // keep the drops on screen (phones in portrait)
          parts.push({x:sx, y:sy, vx, vy, img, kind, sz, life:0});
        }
      });
    }
    const gy = L.spray ? svgToScreen(0, L.ground)[1] + 6 : innerHeight;
    spX.setTransform(1,0,0,1,0,0); spX.clearRect(0,0,spCv.width,spCv.height); spX.scale(dpr,dpr);
    parts = parts.filter(p=>{
      p.vy += Math.max(420, stage.getBoundingClientRect().width) * 1.3 * dt; p.x += p.vx*dt; p.y += p.vy*dt; p.life += dt;
      if(p.y >= gy){ splashes.push({x:p.x, y:gy, img:dropImg.splash[rnd(3)], sz:p.sz*1.5, t:0}); return false; }
      if(p.x > innerWidth + 50) return false;
      const ang = Math.atan2(p.vy, p.vx) - (p.kind==='drop' ? Math.PI/4 : 0);
      const w = p.sz, h = p.sz * p.img.height / Math.max(1, p.img.width);
      spX.save(); spX.globalAlpha = Math.max(0, 1 - p.life*.6); spX.translate(p.x, p.y); spX.rotate(ang); spX.drawImage(p.img, -w/2, -h/2, w, h); spX.restore();
      return true;
    });
    splashes = splashes.filter(s=>{
      s.t += dt; if(s.t > .6) return false;
      const w = s.sz * (0.6 + s.t), h = w * s.img.height / Math.max(1, s.img.width);
      spX.globalAlpha = Math.max(0, 1 - s.t/.6); spX.drawImage(s.img, s.x - w/2, s.y - h, w, h); spX.globalAlpha = 1;
      return true;
    });
    if(parts.length || splashes.length || now < sprayUntil) requestAnimationFrame(f);
    else { sprayLoop = false; spX.setTransform(1,0,0,1,0,0); spX.clearRect(0,0,spCv.width,spCv.height); }
  })();
}
function stopSpray(){ sprayUntil = 0; parts = []; splashes = []; }

