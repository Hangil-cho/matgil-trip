// Only a user-initiated download populates this cache. Never store a request
// at runtime: camera photos, input text and map requests are not cache entries.
const cameraPath = new URL(self.registration.scope).pathname;
const siteBase = cameraPath.replace(/\/camera\/?$/, "");
const cacheName = "matgil-camera-v2" + siteBase;
const previousCache = "matgil-camera-v1" + siteBase;
self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || (request.cache === "reload" && request.mode !== "navigate")) return;
  const target = new URL(request.url);
  if (target.origin !== self.location.origin || !target.pathname.startsWith(siteBase + "/")) return;
  const page = target.pathname === cameraPath && request.mode === "navigate";
  const path = target.pathname.slice(siteBase.length);
  if (
    !page &&
    !path.startsWith("/_next/static/") &&
    !path.startsWith("/vision/") &&
    !path.startsWith("/dishes/") &&
    path !== "/food-atlas.webp" &&
    path !== "/icon.svg" &&
    path !== "/_next/image" &&
    path !== "/camera/scan.js"
  )
    return;
  event.respondWith(
    (async () => {
      if (page) {
        try {
          const res = await fetch(request, { signal: AbortSignal.timeout(4500) });
          if (res.ok) return res;
        } catch {
          /* A fresh tab can open offline after the first download. */
        }
      }
      const key = page ? cameraPath : request;
      const cached = await caches.match(key, { cacheName, ignoreVary: true });
      if (cached) return cached;
      // Preserve an earlier travel pack until a new one has finished downloading.
      if (await caches.has(previousCache)) {
        const older = await caches.match(key, { cacheName: previousCache, ignoreVary: true });
        if (older) return older;
      }
      return fetch(request);
    })(),
  );
});
