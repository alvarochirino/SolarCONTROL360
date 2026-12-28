/**
 * Catálogo de materiales y existencias.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, L } from "../base/estado.js";
import { nid } from "../base/formato.js";
import { guardar } from "../base/sincronizacion.js";
import { hoy } from "./fechas.js";

export function catalogo(todos) {
  const base = T.MATERIALES.map(([cod, cat, desc, u, formula, desp, spec, proveedor]) => ({
      cod,
      cat,
      desc,
      u,
      formula,
      desp,
      spec,
      proveedor: proveedor || "",
    })),
    ids = new Set(base.map(b => b.cod));
  const r = base.map(b => ({ ...b, ...(G("catalogo", b.cod) || {}) }));
  L("catalogo").forEach(c => {
    if (!ids.has(c.id)) r.push({ ...c, cod: c.id });
  });
  return todos ? r : r.filter(m => !m.inactivo);
}

// Existencias = suma de movimientos (nunca un contador que dos personas puedan pisar)
export function stock(pid) {
  const r = {};
  for (const m of L("movimientos")) if (!m.destino || (pid && m.destino === pid)) r[m.cod] = N.r2((r[m.cod] || 0) + m.cant);
  return r;
}

export const mover = (cod, cant, destino, motivo, ref) =>
  guardar("movimientos", { id: nid("MOV"), cod, cant, destino: destino || "", motivo, ref: ref || "", fecha: hoy() });
