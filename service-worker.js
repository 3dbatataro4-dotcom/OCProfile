const CACHE_NAME = "oc-profile-app-v127-merch-box";
const APP_SHELL = ["./", "./index.html", "./style.css", "./app-drawer.css", "./app-drawer-enhancements.css", "./app-drawer.js", "./lottery.css", "./lottery.js", "./hogwarts-dorm.css", "./hogwarts-dorm-refine.css", "./hogwarts-dorm.js", "./paro-layouts.css", "./paro-layouts.js", "./character-archive.css", "./character-archive.js", "./scoreboard.css", "./scoreboard.js", "./music.css", "./music-player-refresh.css", "./music.js", "./features.css", "./features-timeline.css", "./timeline-books.css", "./storage-compress.js", "./data.js", "./app.js", "./features.js", "./vn-assets.js", "./vn-page.js", "./vn-page.css", "./vn-page-responsive.css", "./vn-layout.js", "./vn-layout.css", "./vn-library.js", "./vn-library.css", "./forum.css", "./forum-chat.css", "./forum-chat-core.js", "./forum-core.js", "./forum-chat.js", "./forum.js", "./cloud-sync-core.js", "./cloud-sync.js", "./cloud-sync.css", "./manifest.webmanifest", "./app-icon-192.png", "./app-icon-512.png"];

APP_SHELL.push('./collab-protocol.js','./collab-service.js','./sync-upload-policy.js','./sync-collaboration.js','./record-identity.js');
APP_SHELL.push('./gallery-masonry.js','./gallery-masonry.css','./cp-library.js','./cp-library.css');
APP_SHELL.push('./record-policy.js','./draft-workspace.css');
APP_SHELL.push('./reader-viewport.js','./timeline-design.css','./cloud-review.js','./save-preference.js','./save-order.js','./reading-motion.css','./timeline-sort.css');
APP_SHELL.push('./interrogation.js','./interrogation.css','./vn-script.js','./vn-polish.js');
APP_SHELL.push('./vn-cg-camera.js','./vn-cg-camera.css','./document-progress.css','./ui-readable.js','./vn-cast-assets.js','./vn-cast-assets.css','./vn-chapters.js','./vn-chapters.css','./tierlist.js','./tierlist.css','./vn-studio.js','./vn-studio.css','./vn-composition.css','./vn-persona.js','./vn-reader-controls.js','./vn-reader-controls.css');
APP_SHELL.push('./vn-preload.js','./vn-preload.css');
APP_SHELL.push('./paper-school.js','./paper-school.css','./paper-school-campus.webp','./paper-school-uniform.webp');

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match(event.request, { ignoreSearch:true }).then(hit => hit || (event.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});

APP_SHELL.push('./asset-ui-state.js','./asset-ui-state.css');

APP_SHELL.push('./birthday-fields.js','./workshop-refinements.css');

APP_SHELL.push('./merch-core.js','./merch-box.js','./merch-box.css','./merch-renderer.js','./vendor/three/three.module.min.js','./vendor/three/three.core.min.js','./vendor/three/OrbitControls.js','./vendor/three/RoomEnvironment.js');
