/**
 * Cotizador · calculadora de campo.
 */
import { L, S } from "../../base/estado.js";
import { esc, f10 } from "../../base/formato.js";
import { puede } from "../../base/permisos.js";
import { calc, n0 } from "./estado.js";
import { pilE } from "./estimaciones.js";
import { formulario } from "./formulario.js";
import { avisos, cifras, precision, sinMar, tablaMat, texto } from "./resultado.js";

/* ---------- app de campo ---------- */
export function campo() {
  if (!puede("estimar"))
    return `<h1>Calcular un sistema</h1><p class="okc">Este perfil no usa la calculadora. Si la necesita, hable con su supervisor, por favor.</p>`;
  const r = calc(),
    mias = L("estimaciones")
      .filter(x => x.creadoPor === S.uid && !x.anulada)
      .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
  return `<button class="volver" data-ir="campo">Volver al inicio</button><h1>Calcular un sistema</h1><p>Elija el dato que ya tiene. Con uno solo le mostramos todo lo demás.</p>${formulario()}${
    r.falta
      ? `<p class="aunno" role="status">${esc(r.falta)}</p>`
      : `<section class="cs ok"><ul class="cif">${cifras(r)
          .map(([a, b, c]) => `<li><small>${a}</small><b>${b}</b><small>${c}</small></li>`)
          .join(
            ""
          )}</ul>${precision(r)}${avisos(r)}</section>${r.p ? "" : `<p class="aunno">La inversión aparecerá cuando la oficina cargue los precios.</p>`}<button class="cb pri" data-form="estguardar">Enviar a la oficina</button><a class="cb enl" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto(r))}">Compartir por WhatsApp</a><details class="lm"><summary>Lista de materiales (${r.ls.filter(sinMar).length})</summary>${tablaMat(r)}</details><button class="cb" data-acc="estnuevo">Empezar otro cálculo</button>`
  }${
    mias.length
      ? `<h2>Mis cálculos enviados</h2>${mias
          .slice(0, 8)
          .map(
            x =>
              `<section class="cs"><b>${esc(x.cliente)}</b> ${pilE(x)}<p>${n0(x.r.kwp, 2)} kWp, ${x.r.n} paneles · ${f10(x.fecha)}</p><button class="cb" data-acc="estabrir" data-args="${esc(x.id)}">Abrir</button></section>`
          )
          .join("")}`
      : ""
  }`;
}
