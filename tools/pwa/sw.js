// 오프라인용 캐시: 게임 화면(index.html)은 인터넷이 되면 늘 새로 받고(최신 버전 바로 반영), 안 되면 저장본으로. 아이콘 등은 저장본 먼저
const CACHE = 'bunnystar-__VER__';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const page = req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname));
  if (page) { // 게임 화면: 네트워크 먼저 (4초 안에 안 오면 저장본), 받은 건 저장해 두기
    const net = fetch(req, { cache: 'no-cache' }).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', cp)); } return res; });
    const slow = new Promise((r) => setTimeout(r, 4000)).then(() => caches.match('./index.html'));
    e.respondWith(Promise.race([net.catch(() => caches.match('./index.html')), slow.then((hit) => hit || net)]).then((r) => r || net));
    return;
  }
  if (url.origin === location.origin) { // 아이콘 등: 캐시 우선, 없으면 네트워크
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); return res; })));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) { // 주아 글꼴: 받아 두고 오프라인에서도 쓰기
    e.respondWith(caches.match(req).then((hit) => { const net = fetch(req).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); return res; }).catch(() => hit); return hit || net; }));
  }
});
