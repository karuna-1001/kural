// Lets the site open without internet. The network always comes first, so nothing goes stale;
// the copies kept here are used only when it cannot be reached
const CACHE = 'kural-1';
const SHELL = ['/', '/app.js', '/export.js', '/png.js', '/wallpapers.js', '/style.css', '/wallpaper.css', '/messages/ta.json', '/messages/en.json', '/manifest.webmanifest', '/icons/icon.svg'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('kural-') && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

// Chapters are kept, but not searches, which have no end
const kept = (url) => FONTS.includes(url.origin) || (url.origin === location.origin &&
  (SHELL.includes(url.pathname) || url.pathname === '/api/chapters' || url.searchParams.has('chapter')));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.pathname.startsWith('/api-docs')) return;
  if (request.mode === 'navigate') { // every address is the same page
    event.respondWith(fetch(request).catch(async () => await caches.match('/') || Response.error()));
  } else if (kept(url)) event.respondWith(networkFirst(event));
});

async function networkFirst(event) {
  const { request } = event;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)));
      return response;
    }
    return await caches.match(request) || response;
  } catch (err) {
    const copy = await caches.match(request);
    if (copy) return copy;
    throw err;
  }
}
