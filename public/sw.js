// Until October 2026, this site was built with Gatsby and stored itself in the browser with a service
// worker at this address. Browsers that still have it get this one instead, which removes the stored
// pages and itself, and then loads the current site.
self.addEventListener("install", () => self.skipWaiting())

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) await caches.delete(name)
      await self.registration.unregister()
      // Not awaited, because pages only load once this worker is active.
      for (const page of await self.clients.matchAll({ type: "window" })) page.navigate(page.url)
    })()
  )
})
