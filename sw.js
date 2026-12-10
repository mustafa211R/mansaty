/* Service Worker لمنصة طالب — يجعل المنصة قابلة للتثبيت ويعمل بدون اتصال للصفحات المفتوحة سابقاً.
   الاستراتيجية: الشبكة أولاً للصفحات (دائماً أحدث نسخة)، والذاكرة أولاً للملفات الثابتة المُبصَّمة.
   لا يعترض أي طلب إلى /api أو إلى نطاقات خارجية (Google Sheets / Apps Script). */
const VERSION = 'mns-v1';
const PAGES = `${VERSION}-pages`;
const STATIC = `${VERSION}-static`;
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC).then((c) => c.addAll([OFFLINE_URL, '/icons/icon-192.png', '/manifest.webmanifest'])).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mns-') && !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js' || /\.apk$/i.test(url.pathname)) return;
  if (req.headers.has('range')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(PAGES).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match(OFFLINE_URL)))
    );
    return;
  }

  const cacheable = /\.(?:js|css|png|jpe?g|jfif|svg|webp|ico|woff2?|ttf|webmanifest)$/i.test(url.pathname);
  if (!cacheable) return;
  // ملفات التطبيقات المبنية لها بصمة في الاسم (/assets/name-hash.js) فتُخدَّم من الذاكرة أولاً؛
  // بقية الملفات: الشبكة أولاً حتى لا تبقى نسخة قديمة بعد التحديث.
  const hashed = /\/assets\/[^/]+-[A-Za-z0-9_-]{6,}\.(?:js|css)$/.test(url.pathname) || /\.(?:woff2?|ttf)$/i.test(url.pathname);
  const put = (res) => { if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)); } return res; };
  event.respondWith(
    hashed
      ? caches.match(req).then((hit) => hit || fetch(req).then(put))
      : fetch(req).then(put).catch(() => caches.match(req))
  );
});
