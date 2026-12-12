// StockWay Service Worker — PWA สำหรับ Android / vivo Y20 (Chrome)
// กลยุทธ์: network-first สำหรับข้อมูลสด, cache-first สำหรับ asset, fallback offline

const VERSION = 'stockway-v1'
const PRECACHE = [
  '/offline',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE).catch(() => undefined))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // ❌ ห้าม cache: API, SSE stream, การอัปโหลดรูป
  if (url.pathname.startsWith('/api/')) return

  // Navigation → network-first, offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone()
          caches.open(VERSION).then((c) => c.put(request, copy)).catch(() => undefined)
          return res
        })
        .catch(async () => {
          const cached = await caches.match(request)
          if (cached) return cached
          const offline = await caches.match('/offline')
          if (offline) return offline
          return new Response('<h1>ออฟไลน์</h1>', { headers: { 'content-type': 'text/html; charset=utf-8' } })
        })
    )
    return
  }

  // Assets (_nuxt, icons, images) → cache-first
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request).then((res) => {
        if (res.ok && (url.pathname.startsWith('/_nuxt/') || url.pathname.startsWith('/icons/') || /\.(png|svg|css|js|woff2?)$/.test(url.pathname))) {
          const copy = res.clone()
          caches.open(VERSION).then((c) => c.put(request, copy)).catch(() => undefined)
        }
        return res
      })
    })
  )
})

// คลิกแจ้งเตือน → เปิดหน้าเป้าหมาย
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(target)
          return client.focus()
        }
      }
      return self.clients.openWindow(target)
    })
  )
})
