// Jede Version wird komplett geladen und erst dann benutzt, damit nie alte und neue Dateien gemischt sind. Fotos liegen in IndexedDB und werden hier nie angefasst.
const V = '25', C = 'waldlicht-' + V, F = ["./", "app.js", "auto.js", "bank.js", "bild-fuchs.jpg", "bild-kreis.jpg", "bild-muehle.jpg", "bild-nacht.jpg", "bild-nebel.jpg", "bild-regen.jpg", "bild-reh.jpg", "bild-steg.jpg", "bild-winter.jpg", "body.js", "cull.js", "dorf.js", "drohne.js", "fahren.js", "fahren2.js", "fest.js", "film.js", "galerie.js", "game.js", "gfx.js", "holz1.webp", "holz2.webp", "holz3.webp", "holz4.webp", "holz5.webp", "holz6.webp", "icon-180.png", "icon-192.png", "icon-32.png", "icon-512.png", "icon-maskable.png", "imp.js", "index.html", "kamleder.webp", "karriere.js", "klang.js", "klang.mp3", "kueste.js", "labor.js", "labor2.js", "leder.webp", "life.js", "manifest.webmanifest", "mehr.js", "musik.mp3", "papier.webp", "pfosten.webp", "piste.js", "radio.mp3", "route.js", "schatten1.webp", "schatten5.webp", "schild1.webp", "schild2.webp", "schild3.webp", "schrift/overpass-400.woff2", "schrift/overpass-600.woff2", "schrift/overpass-800.woff2", "schrift/overpass-900.woff2", "schrift/patrick-hand.woff2", "sfx.js", "ski.js", "spuren.js", "start.webp", "strasse.js", "tafel.webp", "three.min.js", "tischplatte.webp", "titel.webp", "wagen.js", "winter.js", "world.js"];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C); await Promise.all(F.map(async f => { const r = await fetch(f + '?v=' + V, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(f, r); }));
  if (!(await (await c.match('app.js')).text()).includes("VERSION = '" + V + "'")) { await caches.delete(C); throw new Error('Server noch auf altem Stand'); }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('waldlicht-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || e.request.url.includes('/alt/')) return;
  e.respondWith((async () => { const c = await caches.open(C), h = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }); return h || fetch(e.request); })());
});
