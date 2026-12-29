/**
 * Expediente · fotos.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { S } from "../../base/estado.js";
import { esc, f10 } from "../../base/formato.js";
import { boton, img, sec, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.fotos = x => {
  const p = x.p,
    q = S.filtro.foto || "";
  return sec(
    "Registro fotográfico",
    (x.fotos.length
      ? `<div class="filtros"><label>Etapa<select id="fl-foto" data-filtro="foto"><option value="">Todas (${x.fotos.length})</option>${T.FOTOS.map(
          ([k, n]) => {
            const c = x.fotos.filter(f => f.cat === k).length;
            return c ? `<option value="${k}" ${q === k ? "selected" : ""}>${n} (${c})</option>` : "";
          }
        ).join("")}</select></label></div>`
      : "") +
      (T.FOTOS.filter(k => !q || k[0] === q)
        .map(([k, n]) => {
          const r = x.fotos.filter(f => f.cat === k).sort((a, b) => b.fecha.localeCompare(a.fecha));
          return r.length
            ? `<section class="etapa"><h3>${n}</h3><div class="gal">${r.map(f => `<button data-form="foto" data-args="${esc(f.id)}" class="${f.anulada ? "anul" : ""}">${img(f)}<span>${esc(f.desc || "Sin descripción")}<small>${f10(f.fecha)}${f.cliente ? " · visible al cliente" : ""}${f.assetId ? "" : f.assetId === "" ? " · original perdido" : " · por enviar"}${f.anulada ? " · anulada" : ""}</small></span></button>`).join("")}</div></section>`
            : "";
        })
        .join("")
        .replace(/^.+$/s, t => `<div class="etapas">${t}</div>`) || vac("Sin fotografías.")),
    boton("Agregar fotografías", "fotos", [p.id, q || "INMUEBLE"], "pri", "fotos"),
    "Se conserva el archivo original con su huella SHA-256. La fecha y las coordenadas se toman de la cámara cuando la foto las trae."
  );
};
