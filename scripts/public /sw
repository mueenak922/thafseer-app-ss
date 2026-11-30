/* Tafsir al-Jalalayn Learning PWA — Service Worker (offline verses + app shell) */
const CACHE_NAME = 'tafsir-jalalayn-pwa-v1';

/* injected at build time by scripts/inject_sw.mjs (hashed production assets) */
const PRECACHE_ASSETS = [];

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/fonts/fonts.css',
  '/fonts/amiri-arabic-400-normal.woff2',
  '/fonts/noto-malayalam-malayalam-400-normal.woff2',
  '/fonts/jakarta-latin-400-normal.woff2',
  '/data/surahs-index.json',
  '/data/surahs/surah-1.json',
  '/data/surahs/surah-36.json',
  '/data/surahs/surah-67.json',
  '/data/surahs/surah-112.json',
  '/data/surahs/surah-113.json',
  '/data/surahs/surah-114.json',
];

const PRECACHE = [...new Set([...CORE_ASSETS, ...PRECACHE_ASSETS])];

/**
 * Store a response in the cache as a clean, uncompressed Response.
 * Servers may add `Vary: Origin` / `Content-Encoding` headers which break
 * later `cache.match()` lookups — stripping them keeps offline reads reliable.
 */
async function putClean(cache, request, response) {
  try {
    const body = await response.clone().arrayBuffer();
    const headers = new Headers();
    const type = response.headers.get('Content-Type');
    if (type) headers.set('Content-Type', type);
    headers.set('X-Cached-At', new Date().toISOString());
    await cache.put(request, new Response(body, { status: 200, statusText: 'OK', headers }));
  } catch {
    /* quota / opaque response — ignore */
  }
}

async function matchCache(cache, request) {
  return (await cache.match(request, { ignoreVary: true })) || (await cache.match(request.url, { ignoreVary: true }));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        PRECACHE.map(async (url) => {
          try {
            const res = await fetch(url, { cache: 'reload' });
            if (res.ok) await putClean(cache, url, res);
          } catch {
            /* offline during install — runtime caching fills the gap later */
          }
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok) await putClean(cache, request, response);
    return response;
  } catch {
    const cached = (await matchCache(cache, request)) || (fallbackUrl ? await matchCache(cache, fallbackUrl) : null);
    if (cached) return cached;
    return new Response(
      '<!doctype html><meta charset="utf-8"><title>Offline</title><body style="font-family:system-ui;background:#03231a;color:#d1fae5;padding:2rem"><h1>Tafsir al-Jalalayn</h1><p>You are offline and this page has not been cached yet. Reconnect once to cache it.</p></body>',
      { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  /* SPA navigations: network-first, then the cached shell (works fully offline) */
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, '/index.html'));
    return;
  }

  /* verse data: cache-first, then network (fast + offline-first) */
  if (url.pathname.startsWith('/data/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await matchCache(cache, request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) await putClean(cache, request, response);
          return response;
        } catch {
          return new Response(JSON.stringify({ error: 'Offline — this surah is not cached yet' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      })()
    );
    return;
  }

  /* fonts, icons, scripts, styles: cache-first with background refresh */
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await matchCache(cache, request);
      if (cached) {
        fetch(request)
          .then(async (response) => {
            if (response && response.ok) await putClean(cache, request, response);
          })
          .catch(() => {});
        return cached;
      }
      try {
        const response = await fetch(request);
        if (response && response.status === 200) await putClean(cache, request, response);
        return response;
      } catch {
        return new Response('', { status: 503 });
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'CACHE_URLS' && Array.isArray(event.data.urls)) {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        await Promise.all(
          event.data.urls.map(async (u) => {
            try {
              const res = await fetch(u);
              if (res.ok) await putClean(cache, u, res);
            } catch {
              /* ignore */
            }
          })
        );
      })()
    );
  }
});
