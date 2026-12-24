// يحفظ ملفات التطبيق والسور المفتوحة للعمل بدون إنترنت
const CACHE = 'mozakker-v3';
const FILES = ['./', 'index.html', 'style.css', 'prayer.js', 'adhkar.js', 'art.js', 'app.js', 'manifest.json', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
