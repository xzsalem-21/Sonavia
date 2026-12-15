/* SONAVIA · 2026 (C) Xavier Z.P. Todos los derechos reservados. */
/* SONAVIA – service worker: guarda la app para usarla sin conexión.
   Los archivos de música y vídeo NUNCA pasan por aquí: se leen directamente del dispositivo. */
const VERSION = 'sonavia-v2.0.0';
const SHELL = ['./', './index.html', './styles.css', './app.js', './manifest.webmanifest', './opfs-worker.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/media')) return; // la música y los vídeos nunca se guardan en caché
  // Red primero (para recibir actualizaciones), caché si no hay conexión.
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
