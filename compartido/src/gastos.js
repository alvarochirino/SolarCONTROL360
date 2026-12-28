/**
 * Reglas de compras y gastos de obra que usan la web, la app móvil y el servidor.
 */
import { NUCLEO as N } from "./nucleo.js";

/** Compara textos sin tildes, espacios ni signos. */
export const norma = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, ""); // prettier-ignore

/** Estados de un pedido de material. Los tres primeros después de PENDIENTE son la decisión: de dónde sale. */
export const PEDIDO = {
  PENDIENTE: "Esperando respuesta",
  ALMACEN: "Lo entrega el almacén",
  OFICINA: "Lo compra la oficina",
  TECNICO: "Puede comprarlo",
  RECHAZADO: "No aprobado",
  ANULADO: "Anulado",
  ATENDIDO: "Atendido",
};
export const pedidoAbierto = p => ["PENDIENTE", "ALMACEN", "OFICINA", "TECNICO"].includes(p.estado);

/** Lo ya gastado con la autorización de un pedido. */
export const usadoDe = (pedidoId, gastos, menos) =>
  N.r2(
    gastos
      .filter(g => g.pedidoId === pedidoId && g.estado !== "ANULADO" && g.id !== menos)
      .reduce((a, g) => a + (g.total || 0), 0)
  );

/**
 * ¿Un técnico puede registrar esta compra? Devuelve el motivo si no puede, o "" si puede.
 * directa: monto hasta el que compra sin pedir (config general). usado: lo ya gastado con ese pedido.
 */
export function faltaAutorizar(g, { directa, pedido, compra, usado = 0 }) {
  if (g.tipo !== "COMPRA") return "";
  if (g.compraId)
    return compra && !compra.rechazada && compra.paso >= 5 && compra.proyectoId === g.proyectoId
      ? ""
      : "Esa orden de compra no está vigente.";
  if (g.pedidoId) {
    if (!pedido || pedido.proyectoId !== g.proyectoId || pedido.estado !== "TECNICO") return "Ese pedido no autoriza una compra.";
    const tope = (pedido.respuesta || {}).tope || 0;
    return usado + g.total > tope + 0.009
      ? `La compra supera lo autorizado: quedan Bs ${N.r2(Math.max(0, tope - usado))}. Pida una ampliación a su supervisor.`
      : "";
  }
  const d = Number(directa) || 0;
  return g.total > d + 0.009
    ? `${d ? `Las compras de más de Bs ${d}` : "Las compras"} necesitan autorización. Primero haga un pedido de material.`
    : "";
}

/** Existencias que corresponden a una compra: { "cod|destino": cantidad }. Las de una orden entran por la recepción. */
export function existenciasDe(g) {
  const r = {};
  if (g.tipo !== "COMPRA" || g.estado === "ANULADO" || g.compraId) return r;
  for (const i of g.items || [])
    if (i.cod) {
      const k = i.cod + "|" + (g.destino === "ALMACEN" ? "" : g.proyectoId);
      r[k] = N.r2((r[k] || 0) + i.cant);
    }
  return r;
}
