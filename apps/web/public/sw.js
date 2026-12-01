/* MindMom service worker — offline app shell for the mother PWA.
 *
 *  - Precaches /crisis (must ALWAYS open, even with no network), the /mom routes and the manifest.
 *  - Navigations: network-first, falling back to the cached page, then to /crisis-safe shell.
 *  - Static assets (/_next/static, fonts, icons): cache-first (they are content-hashed).
 *  - API: network-only for writes (the page's IndexedDB outbox handles offline POSTs);
 *    GET /api/helplines is network-first with a cached fallback.
 *  - Background sync ("mm-outbox"): messages open clients to call flush().
 * Raw audio is never handled here — it never leaves the page's memory.
 */
const VERSION = "mindmom-v1";
const SHELL = `${VERSION}-shell`;
const ASSETS = `${VERSION}-assets`;
const PRECACHE = [
  "/crisis",
  "/mom",
  "/mom/checkin",
  "/mom/epds",
  "/mom/weeks",
  "/mom/chat",
  "/mom/privacy",
  "/manifest.webmanifest",
  "/api/helplines",
  "/icons/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL).then(async (cache) => {
      // Cache /crisis first and on its own: it is the one page that must work offline.
      await cache.add(new Request("/crisis", { cache: "reload" })).catch(() => undefined);
      await Promise.all(PRECACHE.slice(1).map((u) => cache.add(new Request(u, { cache: "reload" })).catch(() => undefined)));
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("mindmom") && !n.startsWith(VERSION)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

const isAsset = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/fonts/") ||
  url.pathname.startsWith("/icons/") ||
  /\.(?:woff2?|ttf|otf|png|svg|ico)$/.test(url.pathname);

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && (url.pathname.startsWith("/mom") || url.pathname === "/crisis")) {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL);
          return (
            (await cache.match(url.pathname)) ||
            (url.pathname.startsWith("/mom") ? await cache.match("/mom") : undefined) ||
            (await cache.match("/crisis")) ||
            new Response("Offline. In an emergency call 112. Tele-MANAS: 14416.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } })
          );
        }),
    );
    return;
  }

  if (url.pathname === "/api/helplines") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || Response.error())),
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return; // network-only

  if (isAsset(url)) {
    event.respondWith(
      caches.open(ASSETS).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
  }
});

self.addEventListener("sync", (event) => {
  if (event.tag !== "mm-outbox") return;
  event.waitUntil(
    self.clients.matchAll({ includeUncontrolled: true, type: "window" }).then((clients) => {
      clients.forEach((c) => c.postMessage({ type: "mm-flush" }));
    }),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});
