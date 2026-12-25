// يحفظ ملفات التطبيق والسور المفتوحة للعمل بدون إنترنت
const CACHE = 'mozakker-v25';
const FILES = ['./', 'index.html', 'style.css', 'prayer.js', 'adhkar.js', 'art.js', 'store.js', 'i18n.js', 'offline.js', 'alerts.js', 'zakat.js', 'names.js', 'ramadan.js', 'more.js', 'teach.js', 'deeds.js', 'extra.js', 'hisn.js', 'plus.js', 'learn.js', 'nafl.js', 'mirath.js', 'study.js', 'recite.js', 'anbiya.js', 'rihla.js', 'umrah.js', 'khalwa.js', 'waraq.js', 'rawi.js', 'data/hisn.json', 'data/nawawi.json', 'app.js', 'manifest.json', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  // ملفات التطبيق فقط؛ بيانات القرآن والتلاوات يحفظها app.js و offline.js
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.headers.has('range')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
