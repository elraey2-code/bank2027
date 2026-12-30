const CACHE = 'bank2027-v23-audiofix';
const ASSETS = ['./index.html', './bank-0.bin', './bank-1.bin', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const a of ASSETS) {
      try { await cache.add(new Request(a, { cache: 'reload' })); } catch (e) {}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    if (req.mode === 'navigate') {
      try {
        const res = await fetch(req);
        if (res && res.ok) { cache.put('./index.html', res.clone()); return res; }
      } catch (e) {}
      const page = await cache.match('./index.html');
      if (page) return page;
      return new Response('', { status: 504, statusText: 'offline' });
    }

    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;

    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
