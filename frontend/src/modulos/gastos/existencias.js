/**
 * Gastos · efecto en almacén.
 */
import { De, L } from "../../base/estado.js";
import { nid } from "../../base/formato.js";
import { guardar } from "../../base/sincronizacion.js";
import { hoy, r2 } from "./comun.js";

export const mueve = (g, i, cant, destino, motivo) =>
  guardar("movimientos", {
    id: nid("MOV"),
    cod: i.cod,
    cant,
    destino,
    motivo,
    ref: g.id,
    fecha: hoy(),
    ...(g.demo ? { demo: true } : {}),
  });

export async function revertir(g) {
  const t = {};
  for (const m of L("movimientos"))
    if (m.ref === g.id) {
      const k = m.cod + "|" + (m.destino || "");
      t[k] = r2((t[k] || 0) + m.cant);
    }
  for (const k in t)
    if (t[k]) {
      const [cod, d] = k.split("|");
      await mueve(g, { cod }, -t[k], d, `Corrección de ${g.codigo}`);
    }
}

export function usos(pid) {
  const r = {};
  for (const m of L("movimientos"))
    if (m.destino === pid) {
      (r[m.cod] = r[m.cod] || { rec: 0, uso: 0 }).rec += m.cant;
    }
  for (const g of De("gastos", pid))
    if (g.tipo === "USO" && g.estado !== "ANULADO")
      for (const i of g.items) (r[i.cod] = r[i.cod] || { rec: 0, uso: 0 }).uso += i.cant;
  for (const k in r) {
    r[k].rec = r2(r[k].rec);
    r[k].uso = r2(r[k].uso);
  }
  return r;
}
