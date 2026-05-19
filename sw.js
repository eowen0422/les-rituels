// Les Rituels · Machiavelli — Service Worker
// Bump CACHE_VERSION when shipping changes to force refresh.

const CACHE_VERSION = 'les-rituels-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=Cormorant+SC:wght@300;400;500&family=Fraunces:opsz,wght@9..144,200;9..144,300;9..144,400;9..144,500&family=Italianno&display=swap';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(CORE_ASSETS);
    try { await cache.add(FONT_CSS); } catch (e) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isFontHost = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com';
  const isSameOrigin = url.origin === self.location.origin;

  if (!isFontHost && !isSameOrigin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(event.request);

    if (cached) {
      event.waitUntil((async () => {
        try {
          const fresh = await fetch(event.request);
          if (fresh && fresh.ok) await cache.put(event.request, fresh.clone());
        } catch (e) {}
      })());
      return cached;
    }

    try {
      const fresh = await fetch(event.request);
      if (fresh && fresh.ok) {
        cache.put(event.request, fresh.clone()).catch(()=>{});
      }
      return fresh;
    } catch (e) {
      if (event.request.mode === 'navigate') {
        const fallback = await cache.match('./index.html');
        if (fallback) return fallback;
      }
      throw e;
    }
  })());
});
