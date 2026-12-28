/**
 * Expediente · compras.
 */
import { acc, boton, sec, vac } from "../componentes.js";
import { P } from "../registroVistas.js";
import { filaCompra, seccionPedidos } from "../vistas/compras.js";

P.compras = x =>
  seccionPedidos(x.p.id) +
  sec(
    "Compras y recepción",
    x.compras
      .sort((a, b) => a.creadoEn.localeCompare(b.creadoEn))
      .map(c => filaCompra(c))
      .join("") ||
      vac((x.comp || {}).sinCompras ? "Todo el material sale de almacén." : "Las solicitudes salen del cómputo aprobado."),
    acc("Todo está en almacén", "sincompras", [x.p.id], "", "compra_crear") +
      boton("Solicitud de compra", "solicitud", [x.p.id], "pri", "compra_crear")
  );
