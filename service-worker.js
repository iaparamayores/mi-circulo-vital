importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDKWorker.js");

const CACHE_NAME = 'circulo-vital-v3';

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(names => {
      return Promise.all(
        names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // ⛔ NUNCA interceptar OneSignal (debe cargar directo de la red)
  if (url.hostname.includes('onesignal.com')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // El HTML NUNCA se cachea (siempre fresco desde GitHub)
  if (url.pathname.endsWith('.html') || url.pathname === '/' || url.pathname.endsWith('/')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Imágenes, CSS, JS propios: caché normal
  event.respondWith(
    caches.match(event.request).then(r => r || fetch(event.request))
  );
});
