/**
 * Expediente · pruebas.
 */
import { B } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { esc, f10, num } from "../../base/formato.js";
import { A } from "../../base/registro.js";
import { acc, boton, minis, pil, sec } from "../componentes.js";
import { P } from "../registroVistas.js";

P.pruebas = x =>
  sec(
    "Protocolo de pruebas",
    T.PRUEBAS.filter(t => t.cond !== "bateria" || +x.p.bateria_kwh > 0)
      .map(t => {
        const r = x.pruebas.filter(q => q.tipo === t.k).sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
        return `<article class="ficha"><header><b>${esc(t.nombre)}</b>${t.obl || t.cond ? "" : pil("Si corresponde")}${boton("Registrar", "prueba", [x.p.id, t.k], "chico", "pruebas")}</header>${
          r
            .map(q => {
              const e = N.resultado(q);
              return `<p>${pil(e, e === "CUMPLE" ? "ok" : e === "NO CUMPLE" ? "mal" : "at")} ${esc(q.circuito || "General")}: ${t.cmp === "conforme" ? esc(q.conforme === "Sí" ? "conforme" : "no conforme") : `<b>${num(q.medido)} ${t.u}</b> (${t.cmp !== "max" ? "mín. " + num(q.min) : ""}${t.cmp === "rango" ? ", " : ""}${t.cmp !== "min" ? "máx. " + num(q.max) : ""})`}<br><small>${esc(q.fuente)} · ${esc([q.instrumento, q.serieInst].filter(Boolean).join(" "))} · ${esc(q.responsable)} · ${f10(q.fecha)}</small></p>${minis(x.p.id, q.id)}`;
            })
            .join("") || "<p class='nota'>Sin registrar</p>"
        }</article>`;
      })
      .join(""),
    acc("Emitir acta", "irapruebas", [x.p.id]),
    "Vale el último resultado de cada circuito."
  );

A.irapruebas = pid => B.abrir("acta", [pid, "PRUEBAS"]);
