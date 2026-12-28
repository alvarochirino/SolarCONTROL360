/**
 * Guardado: primero en el dispositivo y después en el servidor.
 */
import { api } from "../api/index.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { subirArchivo } from "./archivos.js";
import { G, S } from "./estado.js";
import { $ } from "./formato.js";
import { aviso, pintar } from "./interfaz.js";
import { local } from "./memoriaLocal.js";

/* ---------- guardado: primero en el dispositivo, luego en la base ---------- */
export async function guardar(col, obj, motivo) {
  const py = G("proyectos", obj.proyectoId || (col === "proyectos" ? obj.id : ""));
  if (py && py.cerrado && !(col === "proyectos" && (!obj.cerrado || obj.clienteUid !== py.clienteUid)) && col !== "movimientos")
    throw new Error("El expediente está cerrado. Un administrador puede reabrirlo desde el resumen.");
  const ahora = new Date().toISOString();
  const doc = JSON.parse(
    JSON.stringify({
      ...obj,
      creadoEn: obj.creadoEn || ahora,
      creadoPor: obj.creadoPor || S.uid,
      actualizadoEn: ahora,
      actualizadoPor: S.uid,
    })
  );
  S.D[col].set(doc.id, doc);
  await encolar(col + "/" + doc.id, doc, motivo); // la bitácora la escribe el servidor
  pintar();
  vaciar();
  return doc;
}

/**
 * Deja un registro en la cola de envío. ruta: «coleccion/id», «identidades/clave» o «portal/usuario».
 * La cola respeta el orden de trabajo: si el mismo registro ya estaba pendiente, la versión anterior conserva su
 * turno (con otra clave) y la nueva va al final. Así el servidor ve cada paso, y nada llega antes que aquello de lo que depende.
 */
export async function encolar(ruta, doc, motivo) {
  const previo = S.pend.get(ruta),
    nuevo = { doc, motivo: motivo || "", t: Math.max(Date.now(), ultimoTurno + 1) };
  ultimoTurno = nuevo.t;
  try {
    if (previo && !doc.localId) {
      const vieja = `~${previo.t}/${ruta}`;
      S.pend = new Map([...S.pend].map(([k, e]) => (k === ruta ? [vieja, e] : [k, e])));
      S.pend.set(ruta, nuevo);
      await local("salida", "put", clave(vieja), previo);
    } else {
      S.pend.delete(ruta);
      S.pend.set(ruta, nuevo);
    }
    await local("salida", "put", clave(ruta), nuevo);
  } catch (e) {
    console.warn("memoria local", e);
  }
}

let ultimoTurno = 0;

/** Ruta del registro, sin la marca de versión anterior. */
const destino = ruta => ruta.replace(/^~\d+\//, "");

/** En un teléfono compartido, cada persona tiene su propia cola. */
const clave = ruta => S.uid + "|" + ruta;

/** Recupera lo que quedó sin enviar en este dispositivo. */
export async function recuperarCola() {
  const l = await local("salida", "todo").catch(() => []);
  l.filter(([k]) => k.startsWith(S.uid + "|"))
    .sort((a, b) => a[1].t - b[1].t)
    .forEach(([k, e]) => S.pend.set(k.slice(S.uid.length + 1), e));
}

/**
 * Recepción de una orden: se ve al instante y viaja como una sola operación, que el servidor guarda completa o rechaza.
 * local: { compra, movimientos, equipos } calculado con las mismas reglas (compartido/src/recepcion.js).
 */
export async function guardarRecepcion(compraId, recepcion, local) {
  const e = { compraId, recepcion, local };
  ponerRecepcion(e, S.D);
  await encolar("recepcion/" + recepcion.id, e);
  pintar();
  vaciar();
}
function ponerRecepcion({ recepcion, local }, D) {
  if (D.compras) D.compras.set(local.compra.id, local.compra);
  const extra = { creadoPor: S.uid, creadoEn: new Date().toISOString(), actualizadoPor: S.uid, ref: recepcion.id };
  for (const c of ["movimientos", "equipos"]) if (D[c]) for (const x of local[c]) D[c].set(x.id, { ...extra, ...x });
}

/** Lo que todavía no se envió desde este dispositivo se muestra por encima de lo que dice el servidor. */
export function superponer(col, m) {
  for (const [k, e] of S.pend) {
    if (k.startsWith(col + "/")) m.set(k.slice(col.length + 1), e.doc);
    if (k.startsWith("recepcion/") && ["compras", "movimientos", "equipos"].includes(col)) {
      const c = col === "compras" && m.get(e.doc.compraId);
      if (!c || !(c.recepciones || []).some(r => r.id === e.doc.recepcion.id)) ponerRecepcion(e.doc, { [col]: m });
    }
  }
}

const enviar = (ruta, doc, motivo) => {
  const [col, id] = destino(ruta).split("/");
  if (col === "recepcion") return api.operaciones.recepcion({ compraId: doc.compraId, recepcion: doc.recepcion });
  if (col === "identidades") return api.identidades.guardar(id, doc);
  if (col === "portal") return api.portal.publicar(id, doc);
  return api.registros.guardar(col, id, doc, motivo);
};

/** El servidor no aceptó el cambio: se retira de la cola y se vuelve a lo que está guardado. */
async function deshacer(ruta, error) {
  const [col, id] = ruta.split("/"),
    e = S.pend.get(ruta);
  S.pend.delete(ruta);
  await local("salida", "delete", clave(ruta)).catch(() => {});
  if (col === "recepcion") {
    for (const c of ["movimientos", "equipos"]) for (const x of e.doc.local[c]) S.D[c].delete(x.id);
    const d = await api.registros.leer("compras", e.doc.compraId).catch(() => null);
    if (d) S.D.compras.set(d.id, d);
  } else if (S.D[col]) {
    const d = await api.registros.leer(col, id).catch(() => null);
    if (d) S.D[col].set(id, d);
    else S.D[col].delete(id);
  }
  aviso("No se guardó: " + error.message, 1);
}

export const limite = (p, ms) =>
  Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: "unavailable", message: "sin respuesta" }), ms))]);

let reintento = null;

// un mismo archivo se sube una sola vez por sesión
const subidos = new Map();

export const iguales = new Map();

export async function vaciar() {
  if (S.subiendo || !S.conectado || !S.pend.size) return;
  if (navigator.onLine === false) {
    pintarRed();
    return;
  }
  S.subiendo = true;
  pintarRed();
  let fallo = null;
  try {
    for (const [ruta, e] of [...S.pend]) {
      if (S.pend.get(ruta) !== e) break; // la cola cambió mientras se enviaba: se vuelve a empezar por el principio
      let doc = e.doc;
      if (doc.localId && N.vacio(doc.assetId) && !doc.perdido) {
        const y = subidos.get(doc.id);
        doc = y ? { ...doc, ...y } : await subirArchivo(doc);
        if (doc.assetId) subidos.set(doc.id, { assetId: doc.assetId, thumbId: doc.thumbId });
        const col = ruta.split("/")[0],
          act = G(col, doc.id);
        const u = { ...(act || doc), assetId: doc.assetId, thumbId: doc.thumbId, ...(doc.perdido ? { perdido: true } : {}) };
        if (S.D[col]) S.D[col].set(doc.id, u);
        doc = u;
        if (S.pend.get(ruta) === e) {
          e.doc = doc;
          await local("salida", "put", clave(ruta), e).catch(() => {});
        }
      }
      try {
        await limite(enviar(ruta, doc, e.motivo), 25000);
      } catch (x) {
        if (!["rechazado", "no_existe"].includes(x.code)) throw x;
        if (S.pend.get(ruta) === e) await deshacer(ruta, x);
        continue;
      }
      if (S.pend.get(ruta) === e) {
        S.pend.delete(ruta);
        await local("salida", "delete", clave(ruta)).catch(() => {});
        if (doc.localId && doc.assetId && subidos.has(doc.id)) {
          await local("archivos", "delete", doc.localId).catch(() => {});
          delete S.urls[doc.id];
        }
      }
      pintarRed();
    }
    S.error = null;
  } catch (e) {
    fallo = e;
    S.error = e.code || "error";
    console.warn("sincronización", e);
    if (e.code === "sin_sesion") aviso("Su sesión terminó. Vuelva a entrar para enviar lo pendiente; no se perdió nada.", 1);
    else if (e.code !== "unavailable")
      aviso(`No se pudo sincronizar (${e.message || e.code}). El registro sigue en este dispositivo.`, 1);
  }
  S.subiendo = false;
  pintarRed();
  pintar();
  clearTimeout(reintento);
  if (S.pend.size) reintento = setTimeout(vaciar, fallo ? 30000 : 50);
}

addEventListener("online", vaciar);

addEventListener("offline", () => pintarRed());

export function pintarRed() {
  const e = $("#red");
  if (!e) return;
  const n = S.pend.size,
    off = navigator.onLine === false;
  e.className = "red" + (off || n ? " pend" : "");
  e.textContent = off
    ? n
      ? `Sin conexión · ${n} por enviar`
      : "Sin conexión"
    : n
      ? S.subiendo
        ? `Enviando ${n}…`
        : `${n} por enviar`
      : "Al día";
}
