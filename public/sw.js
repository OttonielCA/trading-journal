// Minimal service worker: its only job is to satisfy the installability
// requirement Chromium applies before firing `beforeinstallprompt`, so the
// in-app install guide can drive a one-tap Android install.
//
// The fetch handler is deliberately a no-op pass-through — no caching. chrt's
// data is `force-dynamic` and must never be served stale, and the app already
// works offline-ish for the shell via the browser cache. Do not add a cache
// strategy here without revisiting data freshness.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // No-op: letting the event complete without respondWith() keeps the request
  // on the default network path while still registering a fetch listener.
});
