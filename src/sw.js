// Custom service worker (injectManifest strategy) — replaces the
// auto-generated one specifically so we can add push/notificationclick
// handlers. self.__WB_MANIFEST is filled in at build time by
// vite-plugin-pwa with the same precache list generateSW used to produce,
// so offline/update behavior is unchanged from before.
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from "workbox-precaching";
import { ExpirationPlugin } from "workbox-expiration";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { CacheFirst } from "workbox-strategies";

precacheAndRoute(self.__WB_MANIFEST, { ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^v$/] });
cleanupOutdatedCaches();

// Every page of the site is the same index.html, so open it from the phone
// itself. Networks that struggle to reach us then only have to carry the
// orders and prices, not the whole site, each time.
registerRoute(new NavigationRoute(createHandlerBoundToURL("index.html"), { denylist: [/^\/api\//] }));

// Pictures are kept on the phone once they've been seen. Their file names
// change whenever the picture does, so an old one can never get stuck.
registerRoute(
  ({ url, sameOrigin }) => sameOrigin && /^\/assets\/.+\.(webp|png|jpg|svg)$/.test(url.pathname),
  new CacheFirst({
    cacheName: "pictures",
    plugins: [
      // A missing file comes back as the home page's HTML, so check it really is a picture.
      { cacheWillUpdate: async ({ response }) => (response.ok && response.headers.get("content-type")?.startsWith("image/") ? response : null) },
      new ExpirationPlugin({ maxEntries: 60, purgeOnQuotaError: true }),
    ],
  })
);

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Lumine", body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "Lumine";
  const options = {
    body: data.body || "",
    icon: "/pwa-192x192.png",
    badge: "/badge-96x96.png",
    tag: data.tag || "lumine-notification",
    data: { url: data.url || "/" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Focuses an already-open tab and navigates it, instead of always opening a
// new one — most people already have Lumine open in a tab somewhere.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
