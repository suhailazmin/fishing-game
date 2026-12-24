// Keeps a copy of the game on the device, so it also opens without internet.
// Online players always get the newest version.

/** Raise the number after changing a picture or this file, so every device saves a new copy. */
const CACHE = 'fishing-life-3';
const HOME = new URL('./', self.location).href;
const EXTRAS = ['manifest.webmanifest', 'icon.png', 'app-192.png'];
/** Seconds to wait for a slow connection before opening the saved copy. */
const PATIENCE = 4;

/**
 * Saves a page together with every file it needs. The page goes in last, so a lost
 * connection halfway never leaves a new page without its files.
 */
async function savePage(response) {
  const html = await response.clone().text();
  const files = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(([, path]) => new URL(path, HOME).href);
  const cache = await caches.open(CACHE);
  const missing = [];
  for (const file of new Set(files)) if (!(await cache.match(file))) missing.push(file);
  await cache.addAll(missing);
  await cache.put(HOME, response);

  // Code files get a new name in every version, so the old ones can go.
  for (const { url } of await cache.keys()) {
    if (url.startsWith(`${HOME}assets/`) && !files.includes(url)) await cache.delete(url);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const page = await fetch(HOME, { cache: 'no-cache' });
      if (!page.ok) throw new Error(`Could not load the game: ${page.status}`);
      await savePage(page);
      const cache = await caches.open(CACHE);
      await cache.addAll(EXTRAS.map((path) => new URL(path, HOME).href));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Other projects can share this web address, so only touch this game's own copies.
      const old = (await caches.keys()).filter((name) => name.startsWith('fishing-life-') && name !== CACHE);
      await Promise.all(old.map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

/** The newest page if the internet answers in time, and the saved one if not. */
async function openPage(event) {
  const newest = fetch(HOME, { cache: 'no-cache' }).then((response) => {
    if (!response.ok) throw new Error(`The page answered ${response.status}`);
    event.waitUntil(savePage(response.clone()).catch(() => {}));
    return response;
  });
  const saved = await caches.match(HOME);
  if (!saved) return newest;
  const tooSlow = new Promise((resolve) => setTimeout(() => resolve(saved), PATIENCE * 1000));
  return Promise.race([newest.catch(() => saved), tooSlow]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(HOME)) return;
  const [address] = request.url.split(/[?#]/);
  if (request.mode === 'navigate') {
    // Only the game itself: other addresses, such as a picture, open as usual.
    if (address === HOME || address === `${HOME}index.html`) event.respondWith(openPage(event));
    return;
  }
  event.respondWith(caches.match(request).then((saved) => saved ?? fetch(request)));
});
