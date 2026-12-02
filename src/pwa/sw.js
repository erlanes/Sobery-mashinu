// The game is one page. It is opened fresh from the network when there is one, so a new version shows at once;
// from the cache with no network, or when the network is too slow (and then the fresh copy is kept for next time).
// The rest (manifest, icons): cache first. Requests skip the browser's HTTP cache, or a stale page could be kept.
const C='sm-__VERSION__', PAGE='./index.html', FILES=[PAGE,'./manifest.webmanifest','./icon180.png','./icon512.png'], WAIT=4000;
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{ const q=e.request; if(q.method!=='GET') return;
  if(q.mode==='navigate'){
    const net=fetch(q.url,{cache:'no-cache'}).then(r=>{ if(!r.ok) throw Error(r.status); return [r, r.clone()]; });
    e.waitUntil(net.then(([,cp])=>caches.open(C).then(c=>c.put(PAGE,cp))).catch(()=>{}));
    const kept=()=>caches.match(PAGE), fresh=()=>net.then(([r])=>r);
    e.respondWith(Promise.race([fresh(), new Promise(ok=>setTimeout(ok,WAIT)).then(()=>kept().then(r=>r||fresh()))])
      .catch(()=>kept().then(r=>r||Response.error())));
    return; }
  e.respondWith(caches.match(q,{ignoreSearch:true}).then(r=>r||fetch(q).then(res=>{ if(res.ok){ const cp=res.clone(); caches.open(C).then(c=>c.put(q,cp)); } return res; }).catch(()=>caches.match(PAGE)))); });
