// Optimizador Celular: abre al instante desde la memoria del celular y se actualiza solo en segundo plano.
// No guarda ni envía tus fotos: solo guarda los archivos de la app.
const CACHE = "optcel-v22";
const ARCHIVOS = ["./", "index.html", "manifest.json", "icono-192.png", "icono-512.png", "icono-maskable-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const red = fetch(e.request).then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); } return r; });
  e.waitUntil(red.then(() => {}, () => {}));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(g => g || red));
});
// Recordatorio mensual: si pasó un mes sin analizar, avisa con una notificación.
function leerUltimo() {
  return new Promise(ok => {
    try {
      const r = indexedDB.open("optcel", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onsuccess = () => { try { const q = r.result.transaction("kv").objectStore("kv").get("ultimo"); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch (e) { ok(null); } };
      r.onerror = () => ok(null);
    } catch (e) { ok(null); }
  });
}
async function revisar() {
  const u = await leerUltimo(), dias = u && u.t ? (Date.now() - u.t) / 864e5 : 999;
  if (dias < 30) return;
  await self.registration.showNotification("Optimizador Celular", { body: u ? "Ya pasó un mes: toca para revisar tu celular." : "Toca para revisar tu celular por primera vez.", icon: "icono-192.png", badge: "icono-192.png", tag: "recordatorio" });
}
self.addEventListener("periodicsync", e => { if (e.tag === "recordatorio") e.waitUntil(revisar()); });
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => { for (const w of ws) if ("focus" in w) return w.focus(); return clients.openWindow("./#analizar"); }));
});
