/**
 * Gastos · avisos dentro de la aplicación y números del menú.
 */
import { B, COT } from "../../enlaces.js";
import { G, S } from "../../base/estado.js";
import { bs } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { puede } from "../../base/permisos.js";
import { PAGABLE } from "./comun.js";

let visto = null;

export function marca() {
  const l = S.D.gastos,
    a = document.querySelector('#nav a[href="#pagos"]'),
    n = puede("pagar") ? [...l.values()].filter(g => PAGABLE.includes(g.estado)).length : 0;
  if (a) n ? (a.dataset.n = n) : delete a.dataset.n;
  const ct = document.querySelector('#nav a[href="#cotizador"]'),
    cn = COT.nuevos();
  if (ct) cn ? (ct.dataset.n = cn) : delete ct.dataset.n;
  if (!S.listo) return;
  const e = new Map([...l].map(([k, g]) => [k, g.estado]));
  if (visto)
    for (const [k, s] of e) {
      const v = visto.get(k);
      if (v === s) continue;
      const g = l.get(k),
        p = G("proyectos", g.proyectoId);
      if (!p || !B.veProyecto(p) || g.actualizadoPor === S.uid) continue;
      if (puede("pagar") && PAGABLE.includes(s))
        aviso(
          s === "RECLAMO" ? `${g.codigo}: el instalador no ve el pago` : `Nuevo pago por realizar: ${bs(g.total)}, ${p.cliente}`
        );
      else if (g.creadoPor === S.uid && s === "PAGADO")
        aviso(`Le pagaron ${bs(g.total)} de ${g.codigo}. Muchas gracias por su trabajo.`);
      else if (g.creadoPor === S.uid && s === "OBSERVADO") aviso(`La oficina pidió corregir ${g.codigo}, por favor.`);
      else continue;
      try {
        navigator.vibrate && navigator.vibrate(120);
      } catch {}
    }
  visto = e;
}
