/**
 * Contexto de un proyecto: reúne sus registros en la forma que piden las reglas de nucleo.js.
 * El frontend lo arma con lo que tiene en memoria y el servidor con lo que lee de la base.
 */
import { pedidoAbierto } from "./gastos.js";
import { NUCLEO as N } from "./nucleo.js";

/** Identificador fijo de cada hito. */
export const idHito = (pid, n) => `${pid}-H${String(n).padStart(2, "0")}`;

export function contextoDeObra(p, r, pesos, dia) {
  const hitos = new Map();
  r.hitos.forEach(h => hitos.set(h.n, h));
  const x = { ...r, p, hitos, dia };
  x.avance = N.avance(p, hitos, pesos);
  x.estado = N.estado(x);
  return x;
}

/** Gastos que todavía esperan pago, corrección o entrega. */
export const gastosAbiertos = l => l.filter(g => !["CONFIRMADO", "PAGADO", "REGISTRADO", "ANULADO"].includes(g.estado)).length;

/**
 * Lo que falta para cerrar el expediente: después del cierre ya no se puede registrar nada.
 * x: contexto de la obra; r: { gastos, herramientas, incidentes, danos, preventivos, pedidos }.
 */
export function bloqueosCierreObra(x, r) {
  const b = [],
    cuenta = (l, texto) => l.length && b.push(`${l.length} ${texto}`);
  if ((x.hitos.get(25) || {}).estado !== "VALIDADO") b.push("falta validar la entrega definitiva");
  if (!x.actas.some(a => a.tipo === "CIERRE" && !a.anulada)) b.push("falta generar el informe de cierre en Actas");
  const g = gastosAbiertos(r.gastos);
  if (g) b.push(`${g} gasto(s) sin pagar o anular`);
  cuenta(
    r.herramientas.filter(h => !h.devuelta),
    "herramienta(s) sin devolver"
  );
  cuenta(
    r.incidentes.filter(i => i.estado !== "Resuelto"),
    "incidente(s) sin resolver"
  );
  cuenta(
    r.danos.filter(d => d.estado !== "Resuelto"),
    "daño(s) sin resolver"
  );
  cuenta(
    r.preventivos.filter(p => p.estado !== "Corregido"),
    "riesgo(s) preventivo(s) sin corregir"
  );
  cuenta(
    x.obs.filter(o => o.estado !== "Resuelta"),
    "observación(es) sin resolver"
  );
  cuenta(
    x.compras.filter(c => !c.rechazada && c.paso < 7),
    "compra(s) sin completar"
  );
  cuenta(r.pedidos.filter(pedidoAbierto), "pedido(s) de material sin terminar");
  cuenta(
    x.cambios.filter(c => !c.rechazado && c.paso < 8),
    "orden(es) de cambio sin cierre documental"
  );
  return b;
}

/** ¿La capacitación de la persona está vigente ese día? tipo: "A" altura, "E" eléctrico. */
export const habil = (p, tipo, dia) => {
  const k = tipo === "A" ? ["capAltura", "venceAltura"] : ["capElec", "venceElec"];
  return p && p[k[0]] === "Sí" && p[k[1]] && p[k[1]] >= dia;
};

/** Motivos por los que un checklist no se puede autorizar. */
export function impedimentos(c, persona) {
  const r = N.evaluarCheck(c, c.ambitos || []),
    o = [];
  if (r.pend.length) o.push(`${r.pend.length} punto(s) sin responder`);
  r.falla.filter(f => f.crit).forEach(f => o.push("No cumple: " + f.n));
  for (const a of c.ambitos || []) {
    const m = (c.presentes || []).map(persona).filter(p => !habil(p, a, c.fecha));
    if (m.length)
      o.push(
        `Sin capacitación vigente en ${a === "A" ? "altura" : "trabajo eléctrico"}: ${m.map(p => (p ? p.nombre : "?")).join(", ")}`
      );
  }
  return o;
}
