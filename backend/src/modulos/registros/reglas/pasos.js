/** Compras y órdenes de cambio: avanzan de a un paso y cada paso tiene su responsable. */
import { invalido, noPermitido } from "../../../config/errores.js";

const COMPRA = {
  1: "compra_crear",
  2: "compra_tec",
  3: "compra_adm",
  4: "compra_adm",
  5: "compra_adm",
  6: "recepcion",
  7: "recepcion",
};
const CAMBIO = {
  1: "cambio",
  2: "cambio_tec",
  3: "cambio_tec",
  4: "cambio_adm",
  5: "cambio_tec",
  6: "cambio_tec",
  7: "cambio",
  8: "cambio",
};

export function compras({ antes, ahora, nuevo, demo, puede }) {
  if (demo) return;
  if (antes.rechazada) throw invalido("La solicitud fue rechazada.");
  const a = antes.paso || 0, b = ahora.paso; // prettier-ignore
  const items = antes.items || [], nuevos = ahora.items || []; // prettier-ignore
  if (ahora.rechazada) {
    if (a >= 7) throw invalido("Una compra completa no se rechaza.");
    if (items.some(i => i.ok > 0)) throw invalido("Ya se recibió parte de la orden: corresponde cerrar el saldo.");
    if (!puede(a >= 5 ? "compra_adm" : COMPRA[a + 1])) throw noPermitido("La orden de compra la anula administración.");
    return;
  }
  // El proveedor no entregará el resto: la orden queda por lo recibido y el faltante vuelve a pedirse.
  if (ahora.saldo && !antes.saldo) {
    if (!puede("compra_adm")) throw noPermitido("El saldo de una orden lo cierra administración.");
    if (a !== 6 || b !== 7 || !ahora.saldo.motivo)
      throw invalido("Sólo se cierra el saldo de una recepción parcial, con su motivo.");
    if (
      nuevos.length !== items.length ||
      items.some((i, k) => nuevos[k].cod !== i.cod || nuevos[k].cant !== (i.ok || 0) || (nuevos[k].ok || 0) !== (i.ok || 0))
    )
      throw invalido("La recepción cambió. Actualice la pantalla.");
    return;
  }
  const recibe = a >= 5 && a <= 6 && (b === 6 || b === 7);
  if (nuevo ? b !== 1 : !recibe && b !== a + 1) throw invalido("La compra cambió de paso. Actualice la pantalla.");
  if (!puede(COMPRA[b])) throw noPermitido("Ese paso de la compra lo registra otro perfil.");
  if (b === 5 && !ahora.oc) throw invalido("Falta el número de orden de compra.");
  if (recibe) {
    if (nuevos.length !== items.length || items.some((i, k) => nuevos[k].cod !== i.cod || nuevos[k].cant !== i.cant))
      throw invalido("Las cantidades de una orden emitida no cambian.");
    // Quien recibió sin ver la recepción de otra persona no la borra.
    const ids = new Set((ahora.recepciones || []).map(r => r.id));
    if ((antes.recepciones || []).some(r => !ids.has(r.id)) || items.some((i, k) => (nuevos[k].ok || 0) < (i.ok || 0)))
      throw invalido("Otra persona ya registró una recepción de esta orden. Actualice la pantalla.");
    if (b === 7 && nuevos.some(i => (i.ok || 0) < i.cant)) throw invalido("Falta recibir parte de la orden.");
  }
}

export function cambios({ antes, ahora, nuevo, demo, puede }) {
  if (demo) return;
  if (antes.rechazado) throw invalido("La orden de cambio fue rechazada.");
  const a = antes.paso || 0, b = ahora.paso; // prettier-ignore
  if (ahora.rechazado) {
    if (a >= 6) throw invalido("Una orden aprobada no se rechaza.");
    if (!puede(CAMBIO[a + 1])) throw noPermitido();
    return;
  }
  if (nuevo ? b !== 1 : b !== a + 1) throw invalido("La orden de cambio ya avanzó. Actualice la pantalla.");
  if (!puede(CAMBIO[b])) throw noPermitido("Ese paso lo registra otro perfil.");
  if (b === 6 && !(ahora.aprobTec?.nombre && ahora.aprobTec?.registro))
    throw invalido("La aprobación necesita nombre y registro profesional.");
  if (b === 6 && ahora.reg === "Sí" && !ahora.aprobReg?.ref) throw invalido("Falta la aprobación de la distribuidora.");
}
