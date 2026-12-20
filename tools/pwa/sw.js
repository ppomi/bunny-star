// 오프라인용 캐시: 게임 파일은 먼저 캐시에서, 새 버전은 다음 실행 때 반영
const CACHE = 'bunnystar-__VER__';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) { // 게임 파일: 캐시 우선, 없으면 네트워크
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); return res; })));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) { // 주아 글꼴: 받아 두고 오프라인에서도 쓰기
    e.respondWith(caches.match(req).then((hit) => { const net = fetch(req).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); return res; }).catch(() => hit); return hit || net; }));
  }
});
