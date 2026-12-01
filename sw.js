const CACHE = 'limoneto-gioco-v148';
const CORE = ['./', './index.html', './manifest.webmanifest', './icona-192.png', './icona-512.png', './icona-maskable.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE).catch(() => null)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Pagine, script e dati arrivano sempre dalla rete quando c'è campo (così ogni aggiornamento su GitHub si vede subito);
// la copia salvata serve solo senza rete. Immagini, font e video invece si prendono dalla cache, perché non cambiano.
const STATICO = /\.(png|jpe?g|webp|gif|svg|ico|woff2?|ttf|mp3|mp4|webm|ogg|wav)(\?|$)/i;
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const salva = (res) => {
    if (res && res.status === 200 && (res.type === 'basic' || res.type === 'cors')) {
      const copia = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copia));
    }
    return res;
  };
  if (url.origin === location.origin && !STATICO.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(salva).catch(() => caches.match(req).then((h) => h || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then(salva)));
});
