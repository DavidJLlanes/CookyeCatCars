// Service worker de CookyeCat Cars: la app funciona sin conexión.
// - Página: primero la red (para coger la última versión); sin red, la guardada.
// - Archivos (JS, CSS, iconos): de la caché y se actualizan por detrás.
// - api/ (galería) y version.json: siempre la red; sin conexión la galería avisa sola.
// Al cambiar la estrategia, sube VERSION para empezar con una caché limpia.

const VERSION = 'cookyecat-v2';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(['./', './manifest.webmanifest', './icons/icono-192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // La galería y version.json (aviso de versión nueva) van siempre a la red.
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/') || url.pathname.endsWith('/version.json')) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put('./', copy));
      return res;
    }).catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(req);
    const net = fetch(req).then((res) => {
      if (res.ok) c.put(req, res.clone());
      return res;
    }).catch(() => hit);
    return hit ?? net;
  }));
});
