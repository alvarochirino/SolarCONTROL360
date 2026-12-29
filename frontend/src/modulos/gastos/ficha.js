/**
 * Gastos · ficha de cada registro.
 */
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, S } from "../../base/estado.js";
import { bs, esc, f10, fh, num } from "../../base/formato.js";
import { puede } from "../../base/permisos.js";
import { quien } from "../../base/usuarios.js";
import { PAGABLE, TIPO, ac, adj, bo, editable, pil, r2, veAdj } from "./comun.js";
import { alertas } from "./pagos.js";
import { ruta } from "./transporte.js";

/* ---------- fichas ---------- */
export const detalle = g =>
  `<table class="det"><tbody>${g.items.map(i => `<tr><td><b>${esc(i.desc)}</b>${i.spec ? `<br><small>${esc(i.spec)}</small>` : ""}</td><td>${num(i.cant)} ${esc(i.u)}</td><td>${N.vacio(i.precio) ? "" : bs(r2(i.precio * i.cant))}</td></tr>`).join("")}</tbody></table>`;

export const datosT = g =>
  `<p>${esc(g.origenT)} → ${esc(g.destinoT)}<br>${esc(g.viaje)}${g.km ? ` · ${num(g.km)} km · ${bs(g.total / g.km)} por km` : ""} · <a href="${esc(ruta(g))}" target="_blank" rel="noopener">Ver la ruta</a></p>${g.vehiculo || g.placa || g.tel ? `<p>${esc([g.vehiculo, g.placa, g.tel].filter(Boolean).join(" · "))}</p>` : ""}${g.entrega ? `<p>Entregado el ${f10(g.entrega.fecha)} ${esc(g.entrega.hora)}, recibió ${esc(g.entrega.recibio)}. ${esc(g.entrega.estado)}.${g.entrega.detalle ? " " + esc(g.entrega.detalle) : ""}${g.entrega.motivo ? "<br>Cambio de costo: " + esc(g.entrega.motivo) : ""}</p>` : ""}`;

export const botonesPropios = (g, B1) =>
  [
    g.tipo === "TRANSPORTE" && !g.entrega && g.estado !== "ANULADO" ? B1("Registrar entrega", "entrega", [g.id], "pri") : "",
    editable(g) && g.estado !== "ORDEN"
      ? B1(
          "Corregir",
          { COMPRA: "gasto", USO: "uso", TRANSPORTE: "transporte" }[g.tipo],
          [g.proyectoId, g.id],
          g.estado === "OBSERVADO" ? "pri" : ""
        )
      : g.estado === "ORDEN"
        ? B1("Editar orden", "transporte", [g.proyectoId, g.id])
        : "",
    editable(g) && g.entrega ? B1("Corregir entrega", "entrega", [g.id]) : "",
    editable(g) ? B1("Anular", "anulargasto", [g.id]) : "",
  ].join("");

/** Quien registró el gasto dice si el dinero llegó. */
const respuestaPago = g =>
  g.estado === "PAGADO" && g.creadoPor === S.uid
    ? ac("Sí, recibí el pago", "confirmarpago", [g.id], "pri") + bo("No veo el pago", "reclamo", [g.id])
    : "";

export const ficha = (g, o = {}) => {
  const p = G("proyectos", g.proyectoId) || {},
    q = G("qrs", g.qrId),
    al = o.oficina && PAGABLE.includes(g.estado) ? alertas(g) : [];
  return `<article class="ficha"><header><b>${esc(g.codigo)} · ${TIPO[g.tipo]}</b>${pil(g.estado)}</header><p>${o.obra ? esc(p.cliente) + " · " : ""}${g.total ? `<b>${bs(g.total)}</b> · ` : ""}${esc(g.proveedor || g.entrego || "")}${g.doc ? ` · ${esc(g.tipoDoc || "Nota")} ${esc(g.doc)}` : ""} · ${f10(g.fecha)} · registró ${esc(quien(g.creadoPor))}</p>${g.observado ? `<p class="alerta">Por corregir: ${esc(g.observado.motivo)}</p>` : ""}${g.reclamo ? `<p class="alerta">El instalador no ve el pago: ${esc(g.reclamo.texto)}</p>` : ""}${al.length ? `<ul class="dudas">${al.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}<details><summary>Detalle y respaldo de ${esc(g.codigo)}</summary>${detalle(g)}${g.tipo === "TRANSPORTE" ? datosT(g) : ""}${g.obs ? `<p>${esc(g.obs)}</p>` : ""}${veAdj(adj(g.proyectoId, g.id))}${g.pago ? `<p><b>Pago:</b> ${f10(g.pago.fecha)}, ${esc(g.pago.metodo)} ${esc(g.pago.trans)}${g.pago.n > 1 ? `, dentro de un pago de ${bs(g.pago.lote)} por ${g.pago.n} gastos` : ""}</p>${veAdj(adj(g.proyectoId, g.pago.id))}` : ""}<ul>${(g.historial || []).map(h => `<li>${fh(h.f)} · ${esc(h.t)}${h.x ? ": " + esc(h.x) : ""} · ${esc(quien(h.por))}</li>`).join("")}</ul></details><div class="bots">${o.oficina ? (PAGABLE.includes(g.estado) && puede("pagar") ? bo(g.estado === "RECLAMO" ? "Registrar otro pago" : "Pagar", "pagar", [g.id], "pri") + (g.estado === "RECLAMO" ? bo("Responder", "aclarar", [g.id]) : bo("Devolver", "observargasto", [g.id])) : "") : (puede("gasto") && !p.cerrado ? botonesPropios(g, bo) : "") + respuestaPago(g)}${q ? bo("Ver QR", "verqr", [q.id]) : ""}${ac("PDF", "pdfgasto", [g.id])}</div></article>`;
};
