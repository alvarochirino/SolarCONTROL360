/**
 * Pantalla · seguridad.
 */
import { G, L } from "../../base/estado.js";
import { esc, f10 } from "../../base/formato.js";
import { porF, sec, tInc, tabla, vac } from "../componentes.js";
import { V } from "../registroVistas.js";

V.seguridad = () =>
  sec("Seguridad en todas las obras", tInc(L("incidentes").sort(porF), 1) || vac("Sin incidentes registrados.")) +
  sec(
    "Riesgos por corregir",
    tabla(
      ["Situación", "Orden", "Límite"],
      L("preventivos")
        .filter(p => p.estado !== "Corregido")
        .map(p => [
          `<a href="#p-${esc(p.proyectoId)}-danos">${esc(p.tipo)}</a><br><small>${esc((G("proyectos", p.proyectoId) || {}).codigo)}</small>`,
          esc(p.orden),
          f10(p.limite),
        ]),
      "stack"
    ) || vac("Sin riesgos abiertos.")
  );
