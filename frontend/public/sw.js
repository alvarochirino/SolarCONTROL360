/*
 * Trabajo sin conexión de la app instalada.
 * - La aplicación: de la copia guardada, y se renueva cuando hay señal.
 * - Los datos: siempre del servidor; si no hay señal, lo último que se vio.
 * Lo que se registra sin señal lo guarda la propia aplicación (src/base/sincronizacion.js).
 */
const APP = "sc360-app-v1";
const DATOS = "sc360-datos-v1";
const FOTOS = "sc360-fotos-v1";
const MAX_FOTOS = 300;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(["/", "/inicio.js", "/img/logo.jpg", "/img/guia.jpg"])));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches
      .keys()
      .then(l => Promise.all(l.filter(k => ![APP, DATOS, FOTOS].includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Al cerrar sesión se borra lo que quedó guardado de la obra.
self.addEventListener("message", e => {
  if (e.data === "olvidar") e.waitUntil(Promise.all([caches.delete(DATOS), caches.delete(FOTOS)]));
});

async function redPrimero(pedido, caja) {
  const c = await caches.open(caja);
  try {
    const r = await fetch(pedido);
    if (r.ok) c.put(pedido, r.clone());
    return r;
  } catch (e) {
    const g = await c.match(pedido);
    if (g) return g;
    throw e;
  }
}

async function copiaPrimero(pedido, caja, max) {
  const c = await caches.open(caja), g = await c.match(pedido); // prettier-ignore
  if (g) return g;
  const r = await fetch(pedido);
  if (r.ok) {
    await c.put(pedido, r.clone());
    if (max) {
      const k = await c.keys();
      if (k.length > max) await c.delete(k[0]);
    }
  }
  return r;
}

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname === "/api/eventos") return;
  if (/^\/api\/(registros|sesion|noticias|usuarios\/nombres|portal\/mio)/.test(u.pathname))
    e.respondWith(redPrimero(e.request, DATOS));
  else if (u.pathname.startsWith("/api/archivos/")) e.respondWith(copiaPrimero(e.request, FOTOS, MAX_FOTOS));
  else if (u.pathname.startsWith("/api/")) return;
  else if (u.pathname.startsWith("/assets/") || u.pathname.startsWith("/img/")) e.respondWith(copiaPrimero(e.request, APP));
  else e.respondWith(redPrimero(e.request.mode === "navigate" ? new Request("/") : e.request, APP));
});
