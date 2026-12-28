/**
 * Expediente · danos.
 */
import { De } from "../../base/estado.js";
import { bs, esc, f10 } from "../../base/formato.js";
import { boton, minis, pil, porF, sec, tabla, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.danos = x =>
  sec(
    "Daños a equipos y materiales",
    tabla(
      ["Equipo", "Origen", "Valor", "Estado", ""],
      De("danos", x.p.id)
        .sort(porF)
        .map(d => [
          `<b>${esc(d.equipo)}</b> ${esc(d.serie)}<br>${esc(d.desc)}${minis(x.p.id, d.id)}`,
          esc(d.causante),
          d.valor ? bs(d.valor) : "—",
          pil(d.estado, d.estado === "Resuelto" ? "ok" : ""),
          boton("Seguimiento", "dano", [x.p.id, d.id], "chico", "danos"),
        ]),
      "stack"
    ) || vac("Sin daños registrados."),
    boton("Registrar daño", "dano", [x.p.id], "pri", "danos")
  ) +
  sec(
    "Riesgos a futuro",
    tabla(
      ["Situación", "Orden de corrección", "Límite", "Estado", ""],
      De("preventivos", x.p.id).map(d => [
        `<b>${esc(d.tipo)}</b><br>${esc(d.ubicacion)}${minis(x.p.id, d.id)}`,
        `${esc(d.orden)}<br><small>${esc(d.responsable)}</small>`,
        f10(d.limite),
        pil(d.estado, d.estado === "Corregido" ? "ok" : "at"),
        boton("Seguimiento", "preventivo", [x.p.id, d.id], "chico", "danos"),
      ]),
      "stack"
    ) || vac("Sin situaciones registradas."),
    boton("Registrar riesgo", "preventivo", [x.p.id], "pri", "danos"),
    "Situaciones que todavía no causaron daño y necesitan corrección."
  );
