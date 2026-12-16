importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");

const CACHE_NAME = 'circulo-vital-v3';

// ===== OÍDO 1: Recibir push VAPID =====
self.addEventListener('push', event => {
  if (!event.data) return;
  
  let data = {};
  try { data = event.data.json(); } catch (e) { data = { mensaje: event.data.text() }; }
  
  const titulo = data.tipo === 'sos' ? '🚨 EMERGENCIA SOS' : '🔔 Círculo Vital';
  const cuerpo = data.mensaje || 'Tu familiar necesita ayuda';
  
  event.waitUntil(
    self.registration.showNotification(titulo, {
      body: cuerpo,
      icon: './icon-192.png',
      badge: './icon-192.png',
      vibrate: [1000, 500, 1000, 500, 1000],
      requireInteraction: true,
      tag: 'cv-sos-' + Date.now(),
      data: { 
        tipo: data.tipo || 'general',
        lat: data.lat || null,
        lon: data.lon || null,
        from: data.from || null
      }
    })
  );
});

// ===== OÍDO 2: Al tocar la notificación =====
self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  const data = event.notification.data || {};
  const esSOS = data.tipo === 'sos';
  
  // Abrir la app con parámetro ?sos=1 si es emergencia
  const urlAbrir = esSOS ? '/?sos=1' : '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      // Si ya hay una ventana abierta, reutilizarla
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(urlAbrir);
          return client.focus();
        }
      }
      // Si no, abrir una nueva
      if (clients.openWindow) {
        return clients.openWindow(urlAbrir);
      }
    })
  );
});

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
