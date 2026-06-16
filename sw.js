/* =========================================
   Service Worker - 离线缓存
   ========================================= */

const CACHE_NAME = 'recipe-app-v1';

// 需要预缓存的静态资源
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/css/style.css',
  '/js/utils.js',
  '/js/db.js',
  '/js/components.js',
  '/js/app.js',
  '/images/icon-192.png',
  '/images/icon-512.png'
];

// 安装阶段：预缓存关键资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// 激活阶段：清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// 请求拦截：缓存优先，网络回退
self.addEventListener('fetch', (event) => {
  // 只处理 GET 请求
  if (event.request.method !== 'GET') return;

  // 跳过非同源请求（如 CDN 资源）
  if (!event.request.url.startsWith(self.location.origin)) return;

  // 静态资源使用缓存优先策略
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      // 没有缓存则从网络获取
      return fetch(event.request).then((response) => {
        // 只缓存有效的响应
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        // 克隆响应再缓存（因为响应流只能消费一次）
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          // 只缓存同源资源
          if (event.request.url.startsWith(self.location.origin)) {
            cache.put(event.request, responseToCache);
          }
        });

        return response;
      }).catch(() => {
        // 网络不可用时，返回离线页面或空响应
        // 对于 API 请求（IndexedDB 操作在客户端），这里不会影响功能
        return new Response('离线中', { status: 503 });
      });
    })
  );
});
