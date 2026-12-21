// The build injects version and resources. Scope isolates apps sharing a Pages origin.
const scope = self.registration.scope;
const prefix = "kchlk:" + scope + ":";
const cacheName = prefix + version;
const files = new Map(
  resources.map(([name, integrity]) => [new URL(name, scope).href, integrity]),
);
const shell = new URL("index.html", scope).href;
async function precache(cache, urls) {
  await cache.addAll(
    urls.map(
      (url) => new Request(url, { cache: "reload", integrity: files.get(url) }),
    ),
  );
}
self.addEventListener("install", (event) => {
  // An incomplete release never replaces the working version. Leave upgrades
  // waiting until all tabs using the previous version have closed.
  event.waitUntil(
    caches.open(cacheName).then((cache) => precache(cache, [...files.keys()])),
  );
});
async function removeOldReleases() {
  const keys = await caches.keys();
  // Check after the snapshot. A newer release may have started installing
  // while Cache Storage was listing keys, or this worker may have retired.
  const { active, installing, waiting } = self.registration;
  if (!active || active !== self.serviceWorker || installing || waiting) return;
  await Promise.all(
    keys
      .filter(
        (key) =>
          key !== cacheName &&
          key.startsWith(prefix) &&
          /^[a-f0-9]{64}$/.test(key.slice(prefix.length)),
      )
      .map((key) => caches.delete(key)),
  );
}
self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([self.clients.claim(), removeOldReleases().catch(() => {})]),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  const url = request.mode === "navigate" ? shell : request.url;
  if (!files.has(url)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(url);
      if (hit) return hit;
      const response = await fetch(url, {
        integrity: files.get(url),
        cache: "reload",
      });
      if (response.ok) await cache.put(url, response.clone()).catch(() => {});
      return response;
    })(),
  );
});
self.addEventListener("message", (event) => {
  if (event.data !== "offline-status" || !event.ports[0]) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const cached = new Set((await cache.keys()).map((r) => r.url));
      const missing = [...files.keys()].filter((url) => !cached.has(url));
      if (missing.length) await precache(cache, missing);
    })().then(
      () => {
        event.ports[0].postMessage(true);
        // Safari can retain a previous release across a process restart.
        // Cache maintenance must not delay or invalidate the readiness reply.
        return removeOldReleases().catch(() => {});
      },
      () => event.ports[0].postMessage(false),
    ),
  );
});
