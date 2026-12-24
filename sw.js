// Prima la rete (per avere gli aggiornamenti), poi la copia salvata se sei offline.
const CACHE = 'studio-pt-v19';
const FILE = ['./', 'index.html', 'css/stile.css', 'js/figura.js', 'js/manichino.js', 'js/disegni.js', 'js/disegni-svg.js', 'js/app.js', 'js/studio.js', 'js/allena.js', 'js/teoria.js', 'js/famiglie.js', 'data/famiglie.json', 'data/teoria.json', 'manifest.webmanifest',
  'icons/icona-180.png', 'icons/icona-192.png', 'data/base.json', 'data/video.json',
  ...['forza', 'funzionale', 'mobilita', 'flessibilita', 'crossfit', 'hyrox', 'palestra'].map(f => `data/esercizi-${f}.json`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
