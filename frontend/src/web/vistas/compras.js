/**
 * Pantalla · compras.
 */
import { B } from "../../enlaces.js";
import { PEDIDO, pedidoAbierto } from "@sc360/compartido/gastos.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { De, G, L } from "../../base/estado.js";
import { esc, f10, num } from "../../base/formato.js";
import { acc, boton, minis, pil, sec, tabla, vac } from "../componentes.js";
import { textoPedido } from "../../formularios/pedidos.js";
import { V } from "../registroVistas.js";

export const filaCompra = (c, conP) =>
  `<article class="ficha"><header><b>${esc(c.codigo)}</b>${c.rechazada ? pil(c.oc ? "Orden anulada" : "Rechazada") : pil(T.PASOS_COMPRA[c.paso - 1], c.paso === 7 ? "ok" : "")}</header><p>${conP ? esc((G("proyectos", c.proyectoId) || {}).cliente) + " · " : ""}${c.items.length} materiales${c.proveedor ? " · " + esc(c.proveedor) : ""}${c.oc ? " · OC " + esc(c.oc) : ""}${c.entrega ? " · entrega " + f10(c.entrega) : ""}</p><ol class="pasos">${T.PASOS_COMPRA.map((t, i) => `<li class="${i < c.paso ? "h" : ""}">${t}</li>`).join("")}</ol><details><summary>Materiales</summary>${tabla(
    ["Material", "Pedido", "Recibido", "Dañado"],
    c.items.map(i => [esc(i.desc), `${num(i.cant)} ${esc(i.u)}`, num(i.ok || 0), num(i.mal || 0)])
  )}${(c.recepciones || []).map(r => `<p><b>${f10(r.fecha)} ${esc(r.hora)}</b> · ${esc(r.factura)} · ${esc(r.resultado)} · recibió ${esc(r.responsable)}${r.obs ? "<br>" + esc(r.obs) : ""}</p>${minis(c.proyectoId, r.id)}`).join("")}${c.saldo ? `<p><b>Saldo cerrado ${f10(c.saldo.fecha)}</b> · ${esc(c.saldo.motivo)}<br>No se recibió: ${c.saldo.items.map(i => `${esc(i.desc)} (${num(i.cant)} ${esc(i.u)})`).join(", ")}</p>` : ""}</details><div class="bots">${c.rechazada ? "" : c.paso < 5 ? boton({ 1: "Revisión técnica", 2: "Aprobación administrativa", 3: "Registrar cotizaciones", 4: "Emitir orden de compra" }[c.paso], "compra", [c.id], "pri") : c.paso < 7 ? boton(c.items.some(i => i.ok > 0) ? "Cerrar saldo" : "Anular orden", "cerrarsaldo", [c.id], "", "compra_adm") + boton("Registrar recepción", "recepcion", [c.id], "pri", "recepcion") : ""}</div></article>`;

const PIL = { PENDIENTE: "at", TECNICO: "ok", ATENDIDO: "ok", RECHAZADO: "mal" };

const filaPedido = (p, conP) =>
  `<article class="ficha"><header><b>${esc(p.codigo)}</b>${pil(PEDIDO[p.estado], PIL[p.estado] || "")}</header>${conP ? `<p>${esc((G("proyectos", p.proyectoId) || {}).cliente)}</p>` : ""}${textoPedido(p)}${minis(p.proyectoId, p.id)}<div class="bots">${pedidoAbierto(p) ? (p.estado === "PENDIENTE" ? "" : acc("Terminado", "pedidoatendido", [p.id], "", "compra_crear")) + boton(p.estado === "PENDIENTE" ? "Responder" : "Cambiar respuesta", "responderpedido", [p.id], p.estado === "PENDIENTE" ? "pri" : "", "compra_crear") : ""}</div></article>`;

/** Pedidos de material de una obra, o de todas. Los pendientes van primero. */
export const seccionPedidos = pid => {
  const l = (
    pid
      ? De("pedidos", pid)
      : L("pedidos").filter(p => G("proyectos", p.proyectoId) && B.veProyecto(G("proyectos", p.proyectoId)) && pedidoAbierto(p))
  ).sort(
    (a, b) =>
      (b.estado === "PENDIENTE") - (a.estado === "PENDIENTE") ||
      pedidoAbierto(b) - pedidoAbierto(a) ||
      b.creadoEn.localeCompare(a.creadoEn)
  );
  return sec(
    "Pedidos de la obra",
    l.map(p => filaPedido(p, !pid)).join("") || vac("No hay pedidos de material."),
    pid ? boton("Pedir material", "pedido", [pid], "", "pedido") : "",
    "Material que piden los técnicos. Al responder se decide si sale del almacén, lo compra la oficina o lo compra el técnico."
  );
};

V.compras = () =>
  seccionPedidos() +
  sec(
    "Compras de todas las obras",
    L("compras")
      .filter(c => G("proyectos", c.proyectoId) && B.veProyecto(G("proyectos", c.proyectoId)))
      .sort((a, b) => a.paso - b.paso || b.creadoEn.localeCompare(a.creadoEn))
      .map(c => filaCompra(c, 1))
      .join("") || vac("No hay solicitudes. Se generan desde el cómputo aprobado de cada proyecto."),
    acc("Faltantes consolidados", "xlsfaltantes", [])
  );
