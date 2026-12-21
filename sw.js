/* Network-first service worker: always tries the latest files from GitHub Pages,
   falls back to the cached copy when offline. Bump CACHE when you change the file list. */
const CACHE = 'keepsake-v24';
const ASSETS = ['./', './index.html', './css/app.css', './js/templates.js', './js/render.js','./js/text.js', './js/store.js','./js/crop.js', './js/app.js','./js/art.js','./js/paper.js','./js/mounts.js','./js/page-mounts.js','./js/paper3d.js','./js/rich.js','./js/slice.js','./js/studio.js','./js/designer.js','./js/portable.js','./js/workbench.js','./js/pop.js',
  './art/deluxe-chalet.webp', './art/deluxe-stable.webp', './art/deluxe-forest.webp', './art/deluxe-family.webp', './art/deluxe-bethlehem.webp', './art/deluxe-snow.webp', './art/deluxe-trees.webp', './art/deluxe-visitors.webp',
  './art/frames/vintage-sheet.jpg','./art/frames/ornate-frame.jpg','./art/frames/parchment-sheet.jpg','./manifest.webmanifest', './icons/brand.png', './icons/maskable.png', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('keepsake-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== self.location.origin && !fonts) return;
  e.respondWith(
    fetch(r).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }))
  );
});
