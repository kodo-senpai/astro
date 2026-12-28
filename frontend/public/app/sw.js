/* MyDivineAstro service worker: offline app shell + runtime cache for hashed bundles. API calls are never cached. */
const VERSION = 'astro-shell-v1.0.9';
const SHELL = [
  '/app/', '/app/index.html', '/app/config.js', '/app/manifest.webmanifest',
  '/app/icons/icon-192.png', '/app/icons/icon-512.png', '/app/icons/apple-touch-icon.png',
  '/app/assets/img/astro-avatar.webp', '/app/assets/img/tarot-mage.webp', '/app/assets/img/cosmic-mage.webp', '/app/assets/img/shikamaru.webp',
  '/app/fonts/hind-400-dev.woff2', '/app/fonts/hind-400-lat.woff2', '/app/fonts/hind-700-dev.woff2', '/app/fonts/hind-700-lat.woff2', '/app/fonts/space-700-lat.woff2',
  '/app/assets/audio/sfx.mp3', '/app/assets/audio/silence.wav'
];
// Real Rider-Waite-Smith card artwork (78 WebP files) for offline tarot.
const TAROT_RANKS = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'page', 'knight', 'queen', 'king'];
const TAROT_IMAGES = [
  ...Array.from({ length: 22 }, (_, i) => '/app/assets/tarot/major-' + String(i).padStart(2, '0') + '.webp'),
  ...['wands', 'cups', 'swords', 'pentacles'].flatMap((suit) => TAROT_RANKS.map((rank) => '/app/assets/tarot/' + suit + '-' + rank + '.webp'))
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null)));
    await Promise.all(TAROT_IMAGES.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null)));
    // Discover hashed entry bundles (app JS/CSS) and ephemeris WASM/data from the built HTML.
    try {
      const res = await fetch('/app/index.html', { cache: 'reload' });
      if (res.ok) {
        const html = await res.clone().text();
        await cache.put('/app/index.html', res.clone());
        const assets = new Set();
        const re = /(?:src|href)=["']([^"']+)["']/g;
        let m;
        while ((m = re.exec(html))) { if (m[1].startsWith('/app/')) assets.add(m[1]); }
        await Promise.all([...assets].map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => null)));
        // Pull extra hashed vendor files (swisseph .wasm / .data) referenced inside the JS bundle.
        const extra = new Set();
        for (const u of assets) {
          if (!u.endsWith('.js')) continue;
          try {
            const jsRes = await fetch(u, { cache: 'reload' });
            if (!jsRes.ok) continue;
            await cache.put(u, jsRes.clone());
            const js = await jsRes.text();
            const wre = /(?:[./])?([A-Za-z0-9_-]+\.(?:wasm|data))/g;
            let wm;
            while ((wm = wre.exec(js))) extra.add('/app/vendor/' + wm[1]);
          } catch (_e) { /* ignore */ }
        }
        await Promise.all([...extra].map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => null)));
      }
    } catch (_e) { /* offline install still has shell */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('astro-') && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isStaticAsset(url) {
  return url.pathname.startsWith('/app/vendor/') || url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/app/assets/') || url.pathname.startsWith('/app/fonts/') ||
    url.pathname.startsWith('/app/icons/');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never touch API or third-party calls.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // App navigation: network first, fall back to cached shell when offline.
  if (req.mode === 'navigate') {
    if (url.pathname === '/app' || url.pathname.startsWith('/app/')) {
      event.respondWith((async () => {
        try {
          const fresh = await fetch(req);
          const cache = await caches.open(VERSION);
          cache.put('/app/index.html', fresh.clone()).catch(() => {});
          return fresh;
        } catch (_e) {
          const cached = await caches.match('/app/index.html');
          return cached || new Response('<h1>आस्त्रो ऑफ़लाइन है</h1><p>इंटरनेट से जुड़कर फिर खोलें।</p>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        }
      })());
    }
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith((async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const cache = await caches.open(VERSION);
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch (_e) {
        return cached || Response.error();
      }
    })());
  }
});
