
const CACHE_NAME = "lumbila-app-shell-v1";

const APP_FILES = [
  "./",
  "./index.html",
  "./timetable-settings.js"
];

// Install: cache the basic application files.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_FILES);
    })
  );

  self.skipWaiting();
});

// Activate: remove older versions of this app shell cache.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name.startsWith("lumbila-app-shell-") && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );

  self.clients.claim();
});

// Fetch: serve cached application files when available.
// Never cache Supabase or other external requests.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  if (
    url.pathname.includes("/rest/v1/") ||
    url.pathname.includes("/auth/") ||
    url.pathname.includes("/storage/") ||
    url.pathname.includes("/functions/v1/")
  ) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request);
    })
  );
});
