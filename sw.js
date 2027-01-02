const CACHE_NAME = 'elektronik-pro-lab-v8';
const PREFIX = 'elektronik-pro-lab-';
const ASSETS = ['./', './index.html', './style.css', './components.js', './schematics.js', './troubleshoot.js',
  './circuits.js', './ai.js', './multimeter.js', './app.js', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Yalnızca bu uygulamanın eski önbelleklerini sil; aynı alan adındaki diğer projelere dokunma.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Önbellekten hemen ver, arka planda güncelle. API istekleri (farklı kaynak) hiç önbelleğe alınmaz.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE_NAME).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => req.mode === 'navigate' ? cache.match('./index.html') : Response.error());
  }));
});
