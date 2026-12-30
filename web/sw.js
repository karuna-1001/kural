// Lets the site open without internet. For the site itself the network comes first, so nothing goes
// stale; the copies kept here are used only when it cannot be reached
const CACHE = 'kural-9';
const SHELL = ['/', '/app.js', '/export.js', '/play.js', '/sounds.js', '/png.js', '/qr.js', '/commentary.js', '/wallpapers.js', '/fonts.css', '/style.css', '/wallpaper.css', '/messages/ta.json', '/messages/en.json', '/kurals.json', '/manifest.webmanifest', '/icons/icon.svg'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net'];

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

// Chapters with their commentary are kept, but not searches, which have no end. The API may be at
// another address
const isChapter = (url) => url.pathname === '/api/couplets/search' && url.searchParams.has('chapter');
// and the drawings of wallpapers once they have been shown
const kept = (url) => FONTS.includes(url.origin) || (url.origin === location.origin && (SHELL.includes(url.pathname) || url.pathname.startsWith('/art/')));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.pathname.startsWith('/api-docs')) return;
  if (request.mode === 'navigate') { // every address is the same page
    event.respondWith(fetch(request).catch(async () => await caches.match('/') || Response.error()));
  } else if (isChapter(url)) event.respondWith(copyFirst(event));
  else if (url.origin === location.origin && url.pathname.startsWith('/sounds/')) event.respondWith(musicOnce(event));
  else if (kept(url)) event.respondWith(networkFirst(event));
});

// The music is large and never changes, so it is fetched once, when autoplay is first opened
const musicOnce = async (event) => await caches.match(event.request) || networkFirst(event);

// The API may be asleep, so a copy is shown at once and brought up to date for the next time
async function copyFirst(event) {
  const copy = await caches.match(event.request);
  if (!copy) return networkFirst(event);
  event.waitUntil(networkFirst(event).catch(() => {}));
  return copy;
}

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
