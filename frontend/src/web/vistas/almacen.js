/**
 * Pantalla · almacen.
 */
import { O } from "../../enlaces.js";
import { G, L, S } from "../../base/estado.js";
import { esc, f10, num } from "../../base/formato.js";
import { acc, boton, sec, tabla, vac } from "../componentes.js";
import { V } from "../registroVistas.js";

V.almacen = () => {
  const st = O.stock(),
    q = (S.filtro.mat || "").toLowerCase(),
    m = O.catalogo().filter(x => x.cat !== "MO" && (!q || (x.cod + x.desc).toLowerCase().includes(q)) && (q || st[x.cod]));
  return (
    sec(
      "Almacén",
      `<div class="filtros"><label>Buscar material<input id="fl-mat" data-filtro="mat" value="${esc(S.filtro.mat || "")}"></label></div>` +
        (tabla(
          ["Material", "Libre", "Unidad", ""],
          m.map(x => [
            `<b>${esc(x.cod)}</b> ${esc(x.desc)}`,
            num(st[x.cod] || 0),
            esc(x.u),
            boton("Mover", "movimiento", [x.cod], "chico", "almacen"),
          ])
        ) || vac("Sin existencias libres. Registrar una entrada o buscar un material.")),
      boton("Registrar movimiento", "movimiento", [], "pri", "almacen")
    ) +
    sec(
      "Herramientas entregadas",
      tabla(
        ["Herramienta", "Responsable", "Entrega", "Devolución", ""],
        L("herramientas")
          .sort((a, b) => (a.devuelta ? 1 : 0) - (b.devuelta ? 1 : 0))
          .map(x => [
            `${esc(x.nombre)} (${num(x.cant)})<br><small>${esc((G("proyectos", x.proyectoId) || {}).codigo)}</small>`,
            esc(x.responsable),
            f10(x.fecha),
            x.devuelta ? `${f10(x.devuelta)} ${esc(x.estadoDev)}` : x.prevista ? "Prevista " + f10(x.prevista) : "Pendiente",
            x.devuelta ? "" : boton("Devolver", "devolver", [x.id], "chico", "herramientas"),
          ]),
        "stack"
      ) || vac("Las herramientas se entregan desde la pestaña Cuadrilla de cada proyecto.")
    ) +
    sec(
      "Últimos movimientos",
      tabla(
        ["Fecha", "Material", "Cantidad", "Destino", "Motivo"],
        L("movimientos")
          .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
          .slice(0, 40)
          .map(x => [
            f10(x.fecha),
            esc(x.cod),
            num(x.cant),
            x.destino ? esc((G("proyectos", x.destino) || {}).codigo) : "Almacén",
            esc(x.motivo),
          ]),
        "stack"
      ) || vac("Sin movimientos.")
    ) +
    sec(
      "Buscar equipo por código",
      "<p>Fotografiar el código QR o de barras de la placa para ver su historial.</p>",
      acc("Escanear", "escanear", [""], "pri")
    )
  );
};
