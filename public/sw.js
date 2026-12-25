/* Keeps the app working without signal: fresh from the network when there is one, the saved copy when there isn't.
   The ground of each run, in /land/, is left out of this list so it never slows a first visit. It is saved once a run is ridden, or later by hub.js.
   The landing page's film and pictures, in /media/, are never saved. */
const C = 'laps-83', SHELL = ['/', '/home.css', '/home.js', '/homedata.js', '/homejump.js', '/play', '/gear.html', '/hub.css', '/keys.css', '/menu.css', '/motion.js', '/tailor.js', '/steez.js', '/stuff.js', '/face.js', '/pipe.js', '/hall.js', '/cloth/face.cloth', '/cloth/face.webp', '/cloth/baggy.cloth', '/cloth/wide.cloth', '/cloth/shell.cloth', '/cloth/hoodie.cloth', '/cloth/puffer.cloth', '/cloth/baggy.webp', '/cloth/wide.webp', '/cloth/shell.webp', '/cloth/hoodie.webp', '/cloth/anorak.webp', '/cloth/puffer.webp', '/setups.js', '/controlsui.js', '/keys.js', '/views.js', '/crew.js', '/actioncam.js', '/selfie.js', '/actionview.js', '/camui.js', '/replay.js', '/studio.js', '/studio.css', '/video.js', '/hub.js', '/online.js', '/online.css', '/net.js', '/split.js', '/party.js', '/party.css', '/link.js', '/qr.js', '/pad.html', '/pad.js', '/pad.css', '/lessons.js', '/pov.js', '/headcam.js', '/neck.js', '/goggles.js', '/styles.css', '/app.js', '/din.js', '/gear.js', '/tricks.js', '/find.js', '/clips.js', '/sync.js', '/safety.js', '/cloud.js', '/strip.js', '/account.js', '/rider.js', '/freeride.js', '/world.js', '/sound.js', '/course.js', '/ruka.js', '/tremblant.js', '/resorts.js', '/joins.js', '/tremblantmap.js', '/trailmap.js', '/contours.js', '/mountain.js', '/body.js', '/kit.js', '/gloves.js', '/wear.js', '/flow.js', '/wardrobe.js', '/wardrobe.webp', '/coach.js', '/stills.js', '/vendor/three-0.170.0.module.min.js', '/icon.png', '/favicon.png', '/manifest.webmanifest'];
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('laps-') && k !== C).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || (u.origin === location.origin && (u.pathname.startsWith('/api/') || u.pathname.startsWith('/media/'))) || (u.origin !== location.origin && !FONTS.includes(u.hostname))) return;
  const put = r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; };
  const saved = () => caches.match(e.request, { ignoreSearch: u.origin === location.origin });
  if (u.pathname.startsWith('/vendor/') || u.hostname === 'fonts.gstatic.com') return e.respondWith(saved().then(r => r || fetch(e.request).then(put)));
  // weak signal: give the network 4 seconds, then use the saved copy
  e.respondWith((async () => { const net = fetch(e.request).then(put); const slow = new Promise(r => setTimeout(r, 4000)).then(saved); try { return await Promise.race([net, slow.then(r => r || net)]); } catch { return await saved() || Response.error(); } })());
});

