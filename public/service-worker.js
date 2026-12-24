// Keeps a copy of the app, so that a saved list also opens without a connection
const CACHE = 'gptodo-app'

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const page = await fetch('/', { cache: 'reload' })
      const files = [...(await page.clone().text()).matchAll(/(?:href|src)="(\/[^"]+)"/g)].map(([, file]) => file)

      await cache.put('/', page)
      await cache.addAll(files)
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', event => {
  const { request } = event

  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return

  // The newest page if there is a connection. Other files have a new name when they change.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      const saved = await cache.match(request.mode === 'navigate' ? '/' : request)

      if (saved && request.mode !== 'navigate') return saved

      try {
        const response = await fetch(request)

        if (response.ok) await cache.put(request.mode === 'navigate' ? '/' : request, response.clone())

        return response
      } catch (error) {
        if (saved) return saved

        throw error
      }
    })()
  )
})
