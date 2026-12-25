// Cijela verzija (ekran i šifrirani podaci) čuva se zajedno, pa se nikad ne miješaju stara i nova.
const V='troskovnik-8f65f5fd39f3', POPIS=["./","index.html","app.css","a.css","a.js","jezgra.js","broj.js","manifest.json","podaci.bin","ikona-180.png","ikona-192.png","font/instrumentsans-var-latin.woff2","font/instrumentsans-var-latin-ext.woff2"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(POPIS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('troskovnik-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{ const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin) return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?c.match('./'):null)||fetch(e.request)))); });
