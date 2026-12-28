/**
 * Pantalla · proyectos.
 */
import { B, O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { S } from "../../base/estado.js";
import { esc, num } from "../../base/formato.js";
import { barra, boton, modulo, sec, vac } from "../componentes.js";
import { filtrar, filtros } from "../filtros.js";
import { TABS } from "../navegacion.js";
import { P, V } from "../registroVistas.js";

V.proyectos = () =>
  sec(
    "Proyectos",
    filtros() +
      (() => {
        const xs = filtrar();
        return xs.length
          ? `<div class="obras">${xs.map(x => `<button class="obra" data-ir="p-${esc(x.p.id)}-resumen">${modulo(x)}<span><b>${esc(x.p.cliente)}</b><small>${esc(x.p.codigo)} · ${num(x.p.kwp)} kWp · ${esc(x.p.tipo)}</small><em>${esc(T.ESTADOS[x.estado - 1])}</em>${barra(x.avance)}<small>${x.avance} %${O.atrasado(x) ? " · <b>Atrasada</b>" : ""}</small></span></button>`).join("")}</div>`
          : vac("Ningún proyecto coincide.");
      })(),
    boton("Traer desde ASMS", "asms", [], "", "proyectos") + boton("Nuevo proyecto", "proyecto", [], "pri", "proyectos")
  );

V.proyecto = r => {
  const x = O.ctx(r.id);
  if (!x) return vac(S.listo ? "El proyecto no existe o no está disponible para esta cuenta." : "Cargando…");
  if (!B.veProyecto(x.p)) return vac("Este proyecto no está asignado a esta cuenta.");
  return `<header class="cab"><div><h1>${esc(x.p.cliente)}</h1><p>${esc(x.p.codigo)} · ${num(x.p.kwp)} kWp · ${esc(T.ESTADOS[x.estado - 1])}${x.p.demo ? " · Demostración" : ""}</p></div></header><nav class="tabs" aria-label="Módulos del proyecto">${TABS.map(([k, t]) => `<a href="#p-${esc(r.id)}-${k}" ${k === r.tab ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>${(P[r.tab] || P.resumen)(x)}`;
};
