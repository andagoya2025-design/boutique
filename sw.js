/* BOUTIQUE · sw.js 2.4.0 · permite instalar la tienda y el panel como app.
   No guarda nada en caché: siempre pide al servidor (así las versiones nuevas llegan al instante). */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () {});
