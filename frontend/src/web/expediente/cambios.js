/**
 * Expediente · cambios.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { bs, esc, num } from "../../base/formato.js";
import { boton, minis, pil, sec, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.cambios = x =>
  sec(
    "Imprevistos y órdenes de cambio",
    x.cambios
      .map(
        c =>
          `<article class="ficha"><header><b>${esc(c.codigo)} · ${esc(c.tipo)}</b>${c.rechazado ? pil("Rechazado") : pil(c.paso >= 6 ? "Aprobado" : "Sin aprobar", c.paso >= 6 ? "ok" : "at")}</header><p>${esc(c.desc)}</p><p><b>Solución:</b> ${esc(c.solucion)}</p><p>${c.afecta === "Sí" ? "Afecta el diseño aprobado. " : ""}${c.reg === "Sí" ? "Requiere aprobación de la distribuidora. " : ""}${c.impEco !== undefined && c.impEco !== null ? `Costo ${bs(c.impEco)}, asume ${esc(c.paga)}. ` : ""}${c.impCron !== undefined && c.impCron !== null ? `Plazo ${num(c.impCron)} días. ` : ""}${(c.items || []).map(i => `${esc(i.desc)} +${num(i.cant)}`).join(", ")}</p><ol class="pasos">${T.PASOS_CAMBIO.map((t, i) => `<li class="${i < c.paso ? "h" : ""}">${t}</li>`).join("")}</ol>${minis(x.p.id, c.id)}${c.rechazado || c.paso >= 8 ? "" : `<div class="bots">${boton(T.PASOS_CAMBIO[c.paso], "pasocambio", [c.id], "pri")}</div>`}</article>`
      )
      .join("") || vac("Sin imprevistos registrados."),
    boton("Registrar imprevisto", "cambio", [x.p.id], "pri", "cambio"),
    "Un cambio que afecta el diseño no se da por autorizado sin aprobación técnica y, si corresponde, de la distribuidora."
  );
