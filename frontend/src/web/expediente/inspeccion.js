/**
 * Expediente · inspeccion.
 */
import { O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { esc, f10, num } from "../../base/formato.js";
import { boton, kv, minis, pil, sec, tabla, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.inspeccion = x => {
  const p = x.p,
    i = x.insp || {},
    g = i.general,
    t = i.techo,
    f = O.fuentesDe(p.id),
    d = t ? N.dudasTecho(t) : [],
    ok = N.techoHabilita(t);
  return (
    sec(
      "Inspección general",
      g
        ? kv([
            ["Fecha", f10(g.fecha) + " · " + esc(g.tecnico)],
            ["Cubierta", esc(g.cubierta)],
            ["Orientación y pendiente", `${esc(g.orientacion)} · ${num(g.pendiente)}°`],
            ["Superficie", num(g.superficie) + " m²"],
            ["Altura", num(g.altura) + " m"],
            ["Conservación", esc(g.conservacion)],
            ["Acceso", esc(g.acceso)],
            ["Inversor", esc(g.ub_inv)],
            ["Baterías", esc(g.ub_bat)],
            ["Tablero", esc(g.ub_tab)],
            ["Observaciones", esc(g.obs)],
          ]) + minis(p.id, "inspeccion")
        : vac("Sin inspección registrada."),
      boton(g ? "Editar" : "Registrar inspección", "inspgeneral", [p.id], "pri", "inspeccion")
    ) +
    (f.dif.length
      ? sec(
          "Diferencias con el proyecto",
          tabla(
            ["Dato", "Proyecto", "Medido", "Variación", ""],
            f.dif.map(q => [
              esc(q.et),
              `${num(q.p)} ${esc(q.u)}`,
              `<b>${num(q.i)}</b> ${esc(q.u)}`,
              q.var === null ? "" : (q.var > 0 ? "+" : "") + num(q.var * 100, 0) + " %",
              boton(
                "Registrar imprevisto",
                "cambio",
                [p.id, `${q.et}: el proyecto indica ${num(q.p)} ${q.u} y en sitio se midió ${num(q.i)} ${q.u}.`],
                "chico",
                "cambio"
              ),
            ]),
            "stack"
          )
        )
      : "") +
    sec(
      "Auditoría de techo",
      t
        ? `<p class="dict ${ok ? "si" : "no"}">${esc((T.TECHO.dictamen.find(k => k[0] === t.dictamen) || ["", "Sin clasificación"])[1])}${["APTO", "APTO_OBS"].includes(t.dictamen) ? (ok ? ". Montaje habilitado" : ". Pendiente de validación estructural") : ". Montaje no habilitado"}</p>${d.length ? `<ul class="dudas">${d.map(q => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}${t.validacion ? `<p class="ok-t">Validó ${esc(t.validacion.nombre)}, registro ${esc(t.validacion.registro)}: ${esc(t.validacion.sustento)}</p>` : ""}${kv(
            [
              ["Auditó", f10(t.fecha) + " · " + esc(t.tecnico)],
              ["Estructura", esc(t.estructura)],
              ["Correas y vigas", `${esc(t.correas)} / ${esc(t.vigas)}`],
              ["Corrosión y filtraciones", `${esc(t.corrosion)} / ${esc(t.filtraciones)}`],
              ["Fisuras y deformaciones", `${esc(t.fisuras)} / ${esc(t.deformaciones)}`],
              ["Capacidad", esc(t.capacidad)],
              ["Accesos seguros", esc(t.accesos)],
              ["Circulación", esc(t.circulacion)],
              ["Observaciones", esc(t.obs)],
            ]
          )}${minis(p.id, "techo")}`
        : vac("Obligatoria antes de autorizar el montaje."),
      (t && !ok && ["APTO", "APTO_OBS"].includes(t.dictamen)
        ? boton("Validar estructura", "validartecho", [p.id], "pri", "validar_techo")
        : "") + boton(t ? "Editar" : "Auditar techo", "techo", [p.id], t ? "" : "pri", "inspeccion")
    ) +
    sec(
      "Sombras y obstáculos",
      (i.sombras || [])
        .map(
          s =>
            `<article class="ficha"><header><b>${esc(s.tipo)}</b>${pil("Afectación " + (s.afecta || "").toLowerCase())}</header><p>${esc(s.ubicacion)} · ${f10(s.fecha)} ${esc(s.hora)}${s.extension ? ` · ${num(s.extension)} m` : ""}</p>${s.accion !== "Ninguna" ? `<p><b>${esc(s.accion)}.</b> Propietario: ${esc(s.propietario)}. ${s.permiso ? "Permiso: " + esc(s.permiso) : "<b>Sin permiso registrado: no intervenir.</b>"}</p>` : ""}${minis(p.id, s.id)}<div class="bots">${boton("Editar", "sombra", [p.id, s.id], "chico", "inspeccion")}</div></article>`
        )
        .join("") || vac("Sin sombras registradas."),
      boton("Agregar", "sombra", [p.id], "pri", "inspeccion")
    )
  );
};
