/**
 * Expediente · asistente.
 */
import { DOCS } from "../../enlaces.js";
import { De, S } from "../../base/estado.js";
import { esc, fh } from "../../base/formato.js";
import { quien } from "../../base/usuarios.js";
import { acc, pil, sec, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.asistente = x =>
  sec(
    "Asistente técnico",
    S.ia
      ? `<div class="emitir">${Object.entries(DOCS.TAREAS)
          .map(([k, t]) => `<button data-acc="ia" data-perm="ia" data-args="${esc(x.p.id)}|${k}">${t[0]}</button>`)
          .join("")}</div>`
      : vac("El asistente no está disponible en esta cuenta."),
    "",
    "Recomienda, no aprueba. Cada resultado muestra su fundamento y queda por revisar por un profesional."
  ) +
  De("ia", x.p.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .map(r =>
      sec(
        esc(r.titulo),
        `<p>${pil(r.estado, r.estado === "Aceptado" ? "ok" : "at")} ${fh(r.fecha)}${r.revisado ? " · revisó " + esc(quien(r.revisado.por)) : ""}</p><p class="pre">${esc(r.resumen)}</p>${r.hallazgos.map(q => `<article class="ficha"><header><b>${esc(q.titulo)}</b>${pil(q.prioridad)}</header><p>${esc(q.recomendacion)}</p><p><b>Fundamento:</b> ${esc(q.fundamento)}</p><p><b>Datos:</b> ${esc(q.datos)}</p></article>`).join("")}`,
        r.estado === "Por revisar"
          ? acc("Descartar", "iaestado", [r.id, "Descartado"], "", "ia") +
              acc("Aceptar", "iaestado", [r.id, "Aceptado"], "pri", "ia")
          : ""
      )
    )
    .join("");
