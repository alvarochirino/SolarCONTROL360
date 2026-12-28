/**
 * Expediente · cuadrilla.
 */
import { O } from "../../enlaces.js";
import { De, G } from "../../base/estado.js";
import { esc, f10, num } from "../../base/formato.js";
import { boton, minis, porF, sec, tabla, vac, venc } from "../componentes.js";
import { P } from "../registroVistas.js";

P.cuadrilla = x => {
  const p = x.p;
  return (
    sec(
      "Cuadrilla asignada",
      (p.cuadrilla || []).length
        ? tabla(
            ["Persona", "Altura", "Eléctrico"],
            p.cuadrilla
              .map(i => G("personal", i))
              .filter(Boolean)
              .map(q => [
                `<b>${esc(q.nombre)}</b><br><small>${esc(q.cargo)}</small>`,
                venc(q.capAltura, q.venceAltura),
                venc(q.capElec, q.venceElec),
              ])
          )
        : vac("Asignar la cuadrilla en los datos del proyecto."),
      boton("Asignar", "proyecto", [p.id], "", "proyectos")
    ) +
    sec(
      "Jornadas",
      tabla(
        ["Fecha", "Horario", "Presentes", "Actividades", ""],
        De("jornadas", p.id)
          .sort(porF)
          .map(j => [
            f10(j.fecha) + "<br><small>" + esc(j.responsable) + "</small>",
            `${esc(j.ingreso)} a ${esc(j.cierre || "en curso")}`,
            j.presentes.map(i => esc(O.nomP(i))).join(", ") +
              (j.ausentes.length ? `<br><small>Ausentes: ${j.ausentes.map(i => esc(O.nomP(i))).join(", ")}</small>` : ""),
            esc(j.actividades) + minis(p.id, j.id),
            boton(j.cierre ? "Editar" : "Completar", "jornada", [p.id, j.id], "chico", "jornada"),
          ]),
        "stack"
      ) || vac("Sin jornadas registradas."),
      boton("Abrir jornada", "jornada", [p.id], "pri", "jornada")
    ) +
    sec(
      "Herramientas entregadas",
      tabla(
        ["Herramienta", "Responsable", "Entrega", "Devolución", ""],
        De("herramientas", p.id).map(q => [
          `${esc(q.nombre)} (${num(q.cant)})${q.serie ? "<br><small>" + esc(q.serie) + "</small>" : ""}`,
          esc(q.responsable),
          f10(q.fecha),
          q.devuelta ? `${f10(q.devuelta)} · ${esc(q.estadoDev)}` : "Pendiente",
          q.devuelta ? "" : boton("Devolver", "devolver", [q.id], "chico", "herramientas"),
        ]),
        "stack"
      ) || vac("Sin herramientas entregadas."),
      boton("Entregar", "herramienta", [p.id], "pri", "herramientas")
    )
  );
};
