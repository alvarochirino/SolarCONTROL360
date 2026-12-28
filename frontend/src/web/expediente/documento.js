/**
 * Expediente · documento.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De } from "../../base/estado.js";
import { esc, f10, fh, num } from "../../base/formato.js";
import { acc, boton, sec, tabla, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.documento = x => {
  const p = x.p,
    e = x.ext || {},
    ds = De("documentos", p.id),
    q = e.propuesta;
  return `<div class="dos doc"><div>${sec(
    "Datos del proyecto presentado",
    (e.validado
      ? `<p class="ok-t">Validado por ${esc(e.validado.nombre)}, registro ${esc(e.validado.registro)}, el ${f10(e.validado.fecha)}.</p>`
      : `<p class="nota">Sin validar. No se puede cerrar el hito 1 ni avanzar a compras.</p>`) +
      (q && !e.validado
        ? `<details open><summary>Lectura automática del ${fh(q.fecha)}</summary>${
            tabla(
              ["Dato", "Leído", "Página", "Guardado"],
              T.VARS.filter(v => q.vars[v[0]]).map(v => [
                esc(v[1]),
                `${num(q.vars[v[0]].v)} ${esc(v[2])}`,
                q.vars[v[0]].pag || "—",
                num((p.pro || {})[v[0]]),
              ])
            ) || "<p>No se encontraron valores numéricos.</p>"
          }<p><b>Dudas y faltantes:</b> ${esc(q.textos.faltantes || "ninguno indicado")}</p>${acc("Revisar y usar", "usarpropuesta", [p.id], "pri", "documentos")}</details>`
        : "") +
      tabla(
        ["Dato", "Valor"],
        T.VARS.filter(v => v[3] !== "Obra").map(v => [
          esc(v[1]),
          N.vacio((p.pro || {})[v[0]]) ? "<i>Falta</i>" : `${num(p.pro[v[0]], 3)} ${esc(v[2])}`,
        ])
      ) +
      Object.entries(e.textos || {})
        .filter(t => t[1])
        .map(([k, t]) => `<p><b>${esc(k[0].toUpperCase() + k.slice(1))}:</b> ${esc(t)}</p>`)
        .join(""),
    boton("Editar datos", "datospro", [p.id], "", "documentos") +
      (e.validado ? "" : boton("Validar", "validarext", [p.id], "pri", "validar_extraccion"))
  )}</div><div>${sec("Documentos", ds.length ? `<ul class="docs">${ds.map(d => `<li><span><b>${esc(d.tipo)}</b>${esc(d.nombre)} · ${num(d.tam / 1024, 0)} KB${d.assetId ? "" : " · por enviar"}</span>${acc("Ver", "verdoc", [d.id], "chico")}${/pdf/.test(d.mime) ? acc("Leer con IA", "leerpdf", [p.id, d.id], "chico", "documentos") : ""}</li>`).join("")}</ul>` : vac("Cargar el PDF presentado a la CRE."), boton("Cargar", "documento", [p.id], "pri", "documentos"))}<div data-visor></div></div></div>`;
};
