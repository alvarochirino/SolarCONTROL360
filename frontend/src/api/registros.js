/** Colecciones de la obra: lectura con actualización en vivo, y escritura. */
import { escuchar } from "./eventos.js";
import { ErrorApi, pedir } from "./http.js";

const ruta = (col, id) => `/registros/${col}${id ? "/" + encodeURIComponent(id) : ""}`;

export const leer = (col, id) => pedir("GET", ruta(col, id)).catch(e => (e.code === "no_existe" ? null : Promise.reject(e)));
export const guardar = (col, id, datos, motivo) => pedir("PUT", ruta(col, id), { datos, motivo });
export const borrar = (col, id) => pedir("DELETE", ruta(col, id));

/**
 * Entrega la colección completa (Map por id) al principio y cada vez que algo cambia.
 * Si no hay conexión reintenta sola; alFallar se llama sólo si nunca se pudo leer.
 */
export function suscribir(col, alCambiar, alFallar) {
  let m = null,
    pend = new Set(),
    espera = null,
    leyendo = false;
  const entregar = () => alCambiar(new Map(m));
  async function todo() {
    if (leyendo) return;
    leyendo = true;
    try {
      m = new Map((await pedir("GET", ruta(col))).registros.map(d => [d.id, d]));
      entregar();
    } catch (e) {
      if (!m) alFallar(e);
      if (e instanceof ErrorApi && e.code === "unavailable") setTimeout(todo, 10000);
    }
    leyendo = false;
  }
  async function varios() {
    const ids = [...pend];
    pend = new Set();
    if (!m || ids.length > 20) return todo();
    try {
      for (const id of ids) {
        const d = await leer(col, id);
        if (d) m.set(id, d);
        else m.delete(id);
      }
      entregar();
    } catch {
      todo();
    }
  }
  escuchar(col, id => {
    if (id === null) return todo();
    pend.add(id);
    clearTimeout(espera);
    espera = setTimeout(varios, 120);
  });
  todo();
}
