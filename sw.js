// sw.js - Lets Bloodville run offline once it has been opened.
// The game's code, fonts and backgrounds are stored at install; portraits
// and sprites are stored the first time they're shown. Bump CACHE when you
// release a new version so players get it (old caches are then deleted).

const CACHE = "bloodville-v5";

const CORE = [
  "./", "index.html", "manifest.json", "css/style.css",
  "js/story.js", "js/es.js", "js/scenes.js", "js/storylines.js", "js/world.js",
  "js/chapter2.js", "js/game.js", "js/houses.js", "js/life.js", "js/townsfolk.js", "js/systems.js",
  "fonts/bangers.woff2", "fonts/comicneue-400.woff2", "fonts/comicneue-700.woff2",
  "backgrounds/home.jpg", "backgrounds/college.jpg", "backgrounds/schoolyard.jpg",
  "backgrounds/graveyard.jpg", "backgrounds/market.jpg", "backgrounds/friendshouse.jpg", "backgrounds/map.jpg",
  "icons/icon-192.png", "icons/icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Code and pages: network first, so an update shows up as soon as you're
// online, falling back to the stored copy offline. Pictures: stored copy
// first, since they never change under the same name.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const isImage = /\.(jpg|jpeg|png|webp|woff2)$/i.test(new URL(req.url).pathname);
  const store = res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  };
  if (isImage) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(store)));
  } else {
    e.respondWith(fetch(req).then(store).catch(() => caches.match(req).then(hit => hit || caches.match("index.html"))));
  }
});
