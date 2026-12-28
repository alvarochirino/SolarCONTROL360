/**
 * Piezas de la consola: botones, tablas, secciones, fotos y módulo solar de 25 celdas.
 */
import { B } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De, G } from "../base/estado.js";
import { esc, f10 } from "../base/formato.js";
import { puede } from "../base/permisos.js";

export const h = N.hoy;

export const visor = document.createElement("div");

visor.className = "visor";

visor.id = "visor";

visor.innerHTML = "<p>Elegir un documento para verlo junto a los datos.</p>";

export const boton = (t, form, args, c = "", perm = "") =>
  perm && !puede(perm)
    ? ""
    : `<button class="b ${c}" data-form="${form}" data-args="${esc((args || []).join("|"))}">${t}</button>`;

export const acc = (t, a, args, c = "", perm = "") =>
  perm && !puede(perm) ? "" : `<button class="b ${c}" data-acc="${a}" data-args="${esc((args || []).join("|"))}">${t}</button>`;

export const pil = (t, c = "") => `<span class="pil ${c}">${esc(t)}</span>`;

export const vac = (t, b = "") => `<div class="vacio"><p>${t}</p>${b}</div>`;

export const tabla = (cab, fil, c = "") =>
  fil.length
    ? `<div class="scroll"><table class="${c}"><thead><tr>${cab.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${fil.map(f => `<tr>${f.map(x => `<td>${x ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
    : "";

export const kv = a => `<dl class="kv">${a.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v || "—"}</dd></div>`).join("")}</dl>`;

export const sec = (t, cuerpo, bot = "", sub = "") =>
  `<section class="sec"><header><div><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ""}</div><div class="bots">${bot}</div></header>${cuerpo}</section>`;

export const img = (f, m = 1) => {
  const u = B.url(f, m);
  return `<img loading="lazy" ${u ? `src="${esc(u)}"` : `data-local="${esc(f.id)}"`} alt="${esc(f.desc || "Fotografía")}">`;
};

export const minis = (pid, ref) => {
  const f = De("fotos", pid).filter(x => x.ref === ref && !x.anulada);
  return f.length
    ? `<div class="minis">${f
        .slice(0, 6)
        .map(x => `<button data-form="foto" data-args="${esc(x.id)}" aria-label="${esc(x.desc)}">${img(x)}</button>`)
        .join("")}</div>`
    : "";
};

export const barra = p => `<span class="barra" role="img" aria-label="Avance ${p} %"><i style="width:${+p}%"></i></span>`;

/* La pieza central: el módulo solar de 25 celdas. Cada celda es un hito y se enciende al validarse. */
export function modulo(x, grande) {
  return `<div class="modulo ${grande ? "gr" : ""}" ${grande ? "" : `role="img" aria-label="${x.avance} % de avance"`}>${T.HITOS.map(
    k => {
      const d = x.hitos.get(k.n) || {},
        no = !N.aplica(k, x.p),
        e = no ? "na" : (d.estado || "PENDIENTE").toLowerCase(),
        pf = no || d.estado === "VALIDADO" ? 0 : +d.pct || 0;
      return grande
        ? `<button class="cel ${e}" style="--p:${pf}%" data-form="hito" data-args="${esc(x.p.id)}|${k.n}" ${no ? "disabled" : ""} aria-label="Hito ${k.n}, ${esc(k.nombre)}: ${no ? "no corresponde" : e}"><b>${k.n}</b><span>${esc(k.corto)}</span></button>`
        : `<i class="cel ${e}" style="--p:${pf}%"></i>`;
    }
  ).join(
    ""
  )}</div>${grande ? `<p class="encurso">${(k => (k ? `Sigue: ${k.n}. ${esc(k.nombre)}` : "Todos los hitos validados"))(T.HITOS.find(k => N.aplica(k, x.p) && (x.hitos.get(k.n) || {}).estado !== "VALIDADO"))}</p>` : ""}`;
}

export const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

export const venc = (si, f) =>
  si !== "Sí" ? pil("No") : f < h() ? pil("Vencida " + f10(f), "mal") : pil("Hasta " + f10(f), "ok");

export const tInc = (l, conP) =>
  tabla(
    ["Incidente", "Severidad", "Estado", ""],
    l.map(i => [
      `<b>${esc(i.clase)}</b> · ${f10(i.fecha)} ${esc(i.hora)}<br>${conP ? esc((G("proyectos", i.proyectoId) || {}).codigo) + " · " : ""}${esc(i.desc)}${minis(i.proyectoId, i.id)}`,
      pil(i.severidad, ["Alta", "Crítica"].includes(i.severidad) ? "mal" : ""),
      pil(i.estado, i.estado === "Resuelto" ? "ok" : ""),
      boton("Seguimiento", "incidente", [i.proyectoId, i.id], "chico", "incidentes"),
    ]),
    "stack"
  );

export const porF = (a, b) => (b.fecha + (b.hora || "")).localeCompare(a.fecha + (a.hora || ""));
