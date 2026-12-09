const CACHE_NAME = 'circulo-vital-v2';

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll([
        './',
        './manifest.json',
        './icon-192.png',
        './icon-512.png',
        './ginko.png'
      ]);
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(names => {
      return Promise.all(
        names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n))
      );
    })
  );
});

self.addEventListener('fetch', event => {
  const url = event.request.url;
  // El HTML siempre se busca en la red primero (para ver cambios al instante)
  if (url.includes('index.html') || url.endsWith('/')) {
    event.respondWith(
      fetch(event.request)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, copy));
          return res;
        })
        .catch(() => caches.match(event.request)) // si no hay internet, usa caché
    );
    return;
  }
  // Imágenes y estilos: caché primero (más rápido)
  event.respondWith(
    caches.match(event.request).then(r => r || fetch(event.request))
  );
});
