/* global self, caches, Request, URL, fetch */
const prefix = 'play-garden:' + self.registration.scope + ':'
const version = prefix + '__VERSION__'
const files = /* files */ []
const root = self.registration.scope

async function previousCaches() {
  const keys = await caches.keys()
  return keys.filter(key => key.startsWith(prefix) && key !== version)
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    await cache.addAll(files.map(path => new Request(new URL(path, root), { cache: 'reload' })))

    // Apply changes to the app identity or launch mode on the next refresh,
    // even with other tabs open. Ordinary updates wait for the session to end.
    const manifestURL = new URL('manifest.webmanifest', root)
    const current = await (await cache.match(manifestURL)).json()
    for (const key of await previousCaches()) {
      const old = await caches.open(key)
      const manifest = await old.match(manifestURL)
      const data = await manifest?.json().catch(() => null)
      if (!data || (data.id === current.id && data.display === current.display)) continue

      // A refresh during activation may still have HTML referencing the old bundles.
      for (const request of await old.keys()) {
        if (!request.url.startsWith(root + 'assets/') || await cache.match(request)) continue
        const bundle = await old.match(request)
        if (bundle) await cache.put(request, bundle)
      }
      await self.skipWaiting()
    }
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await previousCaches()).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(root)) return
  const key = request.mode === 'navigate' ? new URL('index.html', root).href : request.url
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(key)) ?? fetch(request)
  ))
})
