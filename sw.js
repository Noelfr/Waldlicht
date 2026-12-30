// Neueste Version aus dem Netz, ohne Internet aus dem Speicher
const C = 'waldlicht-4', F = ["./", "app.js", "bild-fuchs.jpg", "bild-kreis.jpg", "bild-muehle.jpg", "bild-nacht.jpg", "bild-nebel.jpg", "bild-regen.jpg", "bild-reh.jpg", "bild-steg.jpg", "bild-winter.jpg", "body.js", "cull.js", "game.js", "gfx.js", "icon-180.png", "icon-192.png", "icon-32.png", "icon-512.png", "icon-maskable.png", "index.html", "life.js", "manifest.webmanifest", "schrift/overpass-400.woff2", "schrift/overpass-600.woff2", "schrift/overpass-800.woff2", "schrift/overpass-900.woff2", "schrift/patrick-hand.woff2", "sfx.js", "three.min.js", "world.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('waldlicht-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => { const c = await caches.open(C); try { const r = await Promise.race([fetch(e.request, { cache: 'no-cache' }), new Promise((_, x) => setTimeout(x, 6000))]); if (r.ok) c.put(e.request, r.clone()); return r; } catch { return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request); } })());
});
