/**
 * Expediente · seguridad.
 */
import { O } from "../../enlaces.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De } from "../../base/estado.js";
import { esc, f10, num } from "../../base/formato.js";
import { quien } from "../../base/usuarios.js";
import { acc, boton, h, pil, porF, sec, tInc, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.seguridad = x => {
  const p = x.p,
    hoyS = x.segs.filter(s => s.fecha === h()),
    aut = hoyS.filter(s => s.autorizado),
    am = [...new Set(aut.flatMap(s => s.ambitos))],
    lt = {};
  x.lotos.sort((a, b) => porF(b, a)).forEach(l => (lt[l.circuito] = l));
  return (
    `<div class="permiso ${aut.length ? "si" : "no"}"><b>${aut.length ? `Hoy se puede trabajar ${am.length ? am.map(a => (a === "A" ? "en altura" : "en circuitos eléctricos")).join(" y ") : "a nivel del piso"}` : "Hoy no hay trabajo autorizado"}</b><span>${aut.length ? "Si cambian el clima o las condiciones, detener y hacer un checklist nuevo." : "Completar la inspección previa y pedir la autorización."}</span></div>` +
    sec(
      "Inspección previa de seguridad",
      x.segs
        .sort(porF)
        .slice(0, 20)
        .map(s => {
          const im = s.autorizado ? [] : O.impedimentos(s),
            r = N.evaluarCheck(s, s.ambitos || []);
          return `<article class="ficha"><header><b>${f10(s.fecha)}</b>${s.autorizado ? pil("Autorizado", "ok") : pil(im.length ? "No apto" : "Por autorizar", im.length ? "mal" : "at")}</header><p>${(s.ambitos || []).map(a => (a === "A" ? "Altura" : "Eléctrico")).join(" y ") || "General"} · ${esc(s.responsable)} · ${s.presentes.length} personas${s.autorizado ? ` · autorizó ${esc(quien(s.autorizado.por))}` : ""}</p>${im.length ? `<ul class="dudas">${im.map(q => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}${
            r.falla.filter(q => !q.crit).length
              ? `<p>No crítico: ${r.falla
                  .filter(q => !q.crit)
                  .map(q => esc(q.n))
                  .join("; ")}</p>`
              : ""
          }${s.autorizado ? "" : `<div class="bots">${boton("Editar", "checklist", [p.id, s.id], "chico", "seguridad")}${acc("Autorizar trabajo", "autorizar", [s.id], "chico pri", "seg_autorizar")}</div>`}</article>`;
        })
        .join("") || vac("Sin inspecciones."),
      boton("Nuevo checklist", "checklist", [p.id], "pri", "seguridad")
    ) +
    sec(
      "Circuitos y bloqueo eléctrico",
      `<p class="alerta">Los paneles generan tensión mientras reciben luz, aunque otras partes del sistema estén desconectadas.</p>${
        Object.keys(lt).length
          ? `<div class="circ">${Object.values(lt)
              .map(
                l =>
                  `<div class="${l.estado.startsWith("Des") ? "ok" : l.estado === "Energizado" ? "mal" : "at"}"><b>${esc(l.circuito)}</b><span>${esc(l.estado)}</span><small>${esc(l.tipo)} · ${N.vacio(l.tension) ? "sin medición" : num(l.tension) + " V"} · ${f10(l.fecha)} ${esc(l.hora)} · hito ${+l.hito}</small></div>`
              )
              .join("")}</div>`
          : vac("Sin registros de bloqueo y etiquetado.")
      }`,
      boton("Registrar LOTO", "loto", [p.id], "pri", "seguridad")
    ) +
    sec(
      "Incidentes y actos inseguros",
      tInc(De("incidentes", p.id).sort(porF)) || vac("Sin incidentes."),
      boton("Registrar incidente", "incidente", [p.id], "pri", "incidentes")
    )
  );
};
