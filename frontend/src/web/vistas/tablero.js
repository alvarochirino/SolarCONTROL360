/**
 * Pantalla · tablero.
 */
import { O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { De } from "../../base/estado.js";
import { bs, esc, f10 } from "../../base/formato.js";
import { acc, barra, sec, tabla, vac } from "../componentes.js";
import { filtrar, filtros, mapa } from "../filtros.js";
import { V } from "../registroVistas.js";

V.tablero = () => {
  const xs = filtrar(),
    ab = xs.filter(x => x.estado < 14),
    sum = f => xs.reduce((a, x) => a + f(x), 0),
    al = xs.map(x => ({ x, ls: (x.comp || {}).aprobado ? O.lineas(x.p.id) : [], pd: O.pedido(x.p.id) }));
  const apr = sum(x => ((x.comp || {}).aprobado || {}).total || 0),
    eje = sum(x => O.ejecutado(x.p.id));
  const K = [
    ["Proyectos activos", ab.filter(x => x.estado >= 10).length],
    ["Proyectos pendientes de iniciar", ab.filter(x => x.estado < 10).length],
    ["Instalaciones concluidas", xs.filter(x => x.estado >= 14).length],
    ["Obras atrasadas", xs.filter(O.atrasado).length],
    ["Materiales pendientes de recibir", al.reduce((a, q) => a + Object.values(q.pd).filter(v => v > 0).length, 0)],
    [
      "Materiales faltantes sin pedir",
      al.reduce(
        (a, q) => a + q.ls.filter(l => !["MO", "HE", "SE"].includes(l.cat) && l.falta - (q.pd[l.cod] || 0) > 0).length,
        0
      ),
    ],
    ["Imprevistos abiertos", sum(x => x.cambios.filter(c => !c.rechazado && c.paso < 6).length)],
    ["Órdenes de cambio", sum(x => x.cambios.length)],
    ["Incidentes de seguridad abiertos", sum(x => De("incidentes", x.p.id).filter(i => i.estado !== "Resuelto").length), 1],
    [
      "Equipos por recibir",
      sum(
        x =>
          x.compras.filter(
            c => !c.rechazada && c.paso >= 5 && c.paso < 7 && c.items.some(i => i.cod.startsWith("EQ") && (i.ok || 0) < i.cant)
          ).length
      ),
    ],
    ["Entregas provisionales", xs.filter(x => [12, 13].includes(x.estado)).length],
    ["Entregas definitivas", xs.filter(x => x.estado >= 14).length],
  ];
  return (
    sec(
      "Tablero gerencial",
      filtros(1) +
        `<div class="dine"><div><span>Avance promedio</span><b>${xs.length ? Math.round(sum(x => x.avance) / xs.length) : 0} %</b></div><div><span>Presupuesto aprobado</span><b>${bs(apr)}</b></div><div><span>Recibido y aceptado</span><b>${bs(eje)}</b>${barra(apr ? Math.min(100, Math.round((eje / apr) * 100)) : 0)}</div></div><div class="kpis">${K.map(([t, n, r]) => `<div class="${r && n ? "riesgo" : ""}"><b>${n}</b><span>${t}</span></div>`).join("")}</div>`,
      acc("Reporte Excel", "xlsobras", [])
    ) +
    sec(
      "Obras",
      tabla(
        ["Proyecto", "Estado", "Avance", "Fin estimado", "Aprobado", "Recibido"],
        xs.map(x => [
          `<a href="#p-${esc(x.p.id)}-resumen">${esc(x.p.codigo)}</a><br>${esc(x.p.cliente)}`,
          esc(T.ESTADOS[x.estado - 1]),
          barra(x.avance) + ` ${x.avance} %`,
          f10(x.p.fin) + (O.atrasado(x) ? "<br><b>Atrasada</b>" : ""),
          (x.comp || {}).aprobado ? bs(x.comp.aprobado.total) : "—",
          bs(O.ejecutado(x.p.id)),
        ]),
        "stack"
      ) || vac("Sin obras con estos filtros.")
    ) +
    sec("Mapa de proyectos", mapa(xs), "", "Posición relativa por coordenadas. El enlace abre cada punto en Google Maps.")
  );
};
