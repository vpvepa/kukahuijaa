/* Kuka huijaa? – offline-tuki. Vaihda VERSIO aina kun peliä päivitetään. */
const VERSIO = "kh-2026-12-30b";
const TIEDOSTOT = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-180.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSIO).then(c => c.addAll(TIEDOSTOT)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSIO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const oma = url.origin === location.origin;
  const fontti = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!oma && !fontti) return;
  // Välimuisti ensin, päivitys taustalla: toimii ilman nettiä ja päivittyy seuraavalla avauksella.
  e.respondWith(caches.open(VERSIO).then(async c => {
    const vanha = await c.match(req, {ignoreSearch: oma});
    const uusi = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => null);
    if (vanha) { e.waitUntil(uusi); return vanha; }
    const r = await uusi;
    return r || (req.mode === "navigate" ? c.match("index.html") : Response.error());
  }));
});
