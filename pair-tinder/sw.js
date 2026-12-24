const CACHE = 'pairtinder-v1';
const CORE = ['index.html', 'app.js', 'styles.css', 'manifest.webmanifest', 'favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))));
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => {
      const keep = keys.filter(k => k !== CACHE);
      return Promise.all(keep.map(k => caches.delete(k)));
    })
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  })));
});
