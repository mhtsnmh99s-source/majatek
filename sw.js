/* Zapisuje aplikację w telefonie, żeby działała bez internetu. Danych użytkownika nie dotyka. */
const V='majatek-2a16777ae3',F=['./', 'index.html', 'app.css', 'app.js', 'store.js', 'xlsx.js', 'font-latin.woff2', 'font-latin-ext.woff2', 'ikona-180.png', 'ikona-192.png', 'manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('majatek-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;e.respondWith(caches.open(V).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))});
