const CACHE = "duelboard-shell-v1";

const APP_PREFIXES = [
  "/participants",
  "/groups",
  "/results",
  "/playoff",
];

function isAppPath(pathname) {
  return (
    pathname === "/" ||
    APP_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  );
}

// Documents and flight requests share a path but must not overwrite each other.
// The RSC query string changes between builds, so the cache key ignores it.
function cacheKey(request) {
  const url = new URL(request.url);
  const isFlight =
    request.headers.get("RSC") === "1" || url.searchParams.has("_rsc");
  url.search = "";
  if (isFlight) {
    url.searchParams.set("__duelboard", "rsc");
  }
  return url.toString();
}

function shouldHandle(request, url) {
  if (request.method !== "GET") {
    return false;
  }
  if (url.origin !== self.location.origin) {
    return false;
  }
  if (url.pathname.startsWith("/api/")) {
    return false;
  }
  if (
    url.pathname.startsWith("/_next/webpack-hmr") ||
    url.pathname.includes("__turbopack")
  ) {
    return false;
  }
  if (request.headers.get("accept")?.includes("text/event-stream")) {
    return false;
  }
  if (request.mode === "navigate") {
    return true;
  }
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    return true;
  }
  return isAppPath(url.pathname);
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const key = new Request(cacheKey(request));
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === "basic") {
      try {
        await cache.put(key, response.clone());
      } catch {
        // The page still gets the response when this body cannot be stored.
      }
    }
    return response;
  } catch (error) {
    const cached = await cache.match(key);
    if (cached) {
      return cached;
    }
    if (request.mode === "navigate") {
      const home = await cache.match(self.location.origin + "/");
      if (home) {
        return home;
      }
    }
    throw error;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache
          .addAll([
            "/",
            "/manifest.webmanifest",
            "/icons/icon-192.png",
            "/icons/icon-512.png",
            "/icons/icon-maskable-512.png",
            "/icons/apple-touch-icon.png",
          ])
          .catch(() => undefined),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (!shouldHandle(event.request, url)) {
    return;
  }
  event.respondWith(networkFirst(event.request));
});
