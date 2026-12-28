/** Pedidos de material: la obra pide, y quien crea compras decide de dónde sale. */
import { pedidoAbierto } from "@sc360/compartido/gastos.js";
import { invalido, noPermitido } from "../../../config/errores.js";

const CONTENIDO = ["items", "motivo", "para", "codigo"];

export function pedidos({ antes, ahora, nuevo, cambios, usuario, demo, puede }) {
  if (demo) return;
  const de = antes.estado, a = ahora.estado, propio = antes.creadoPor === usuario.id; // prettier-ignore
  if (nuevo) {
    if (!puede("pedido")) throw noPermitido();
    if (a !== "PENDIENTE" || ahora.respuesta) throw invalido("Un pedido nuevo espera la respuesta de la oficina.");
  }
  if (nuevo || cambios.some(k => CONTENIDO.includes(k))) {
    if (!nuevo && (de !== "PENDIENTE" || !propio)) throw invalido("Un pedido respondido no cambia: haga otro.");
    if (!ahora.items?.length || ahora.items.some(i => !i.desc || !(i.cant > 0)))
      throw invalido("Indique qué material falta y cuánto.");
    if (!ahora.motivo) throw invalido("Explique para qué lo necesita.");
  }
  if (nuevo || (a === de && !cambios.includes("respuesta"))) return;
  if (["RECHAZADO", "ANULADO", "ATENDIDO"].includes(de)) throw invalido("Ese pedido ya terminó.");
  if (a === "ANULADO") {
    if (!propio && !puede("compra_crear")) throw noPermitido("Sólo puede anularlo quien lo hizo.");
    if (de !== "PENDIENTE") throw invalido("Ese pedido ya fue respondido.");
    return;
  }
  if (a === "ATENDIDO") {
    if (de === "PENDIENTE") throw invalido("Ese pedido todavía no tiene respuesta.");
    if (!propio && !puede("compra_crear")) throw noPermitido();
    if (cambios.includes("respuesta")) throw invalido("La respuesta no cambia al terminar el pedido.");
    return;
  }
  if (!puede("compra_crear")) throw noPermitido("Los pedidos los responde el supervisor o la administración.");
  if (a === "PENDIENTE" || !(pedidoAbierto(ahora) || a === "RECHAZADO")) throw invalido("Falta la respuesta del pedido.");
  if (a === "TECNICO" && !(ahora.respuesta?.tope > 0)) throw invalido("Falta el monto máximo autorizado.");
  if (a === "RECHAZADO" && !ahora.respuesta?.nota) throw invalido("Explique por qué no se aprueba.");
}
