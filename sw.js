const CACHE_NAME = 'nickel-hub-v4'; // <-- Naikkan ke v4 agar tombol dan modal baru muncul
const urlsToCache = [
  './',
  './index.html',
  './style.css',
  './data-config.js',
  './api-services.js',
  './kalkulator-hpm.js',
  './taktik-blending.js',
  './marine-draft.js',
  './control-tower.js',
  './map-gcp.js',     // <-- File ini sudah ditambahkan
  './main.js',
  './manifest.json',
  './icon.png'
];

// Instal Service Worker
self.addEventListener('install', event => {
  self.skipWaiting(); // Memaksa Service Worker baru langsung aktif tanpa menunggu
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(urlsToCache);
      })
  );
});

// Bersihkan Cache Lama (KUNCI AGAR HTML BARU BISA MUNCUL)
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Menghapus cache lama:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Ambil data dari Cache saat Offline
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        return response || fetch(event.request);
      })
  );
});