/**
 * Expediente · resumen.
 */
import { GASTOS, O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { S } from "../../base/estado.js";
import { bs, esc, f10, num } from "../../base/formato.js";
import { acc, boton, kv, modulo, sec } from "../componentes.js";
import { P } from "../registroVistas.js";
import { pendientes } from "../vistas/inicio.js";

P.resumen = x => {
  const p = x.p,
    pr = O.presup(p.id),
    D = O.fuentesDe(p.id).D;
  return (
    `<div class="dos"><div>${modulo(x, 1)}<p class="ley"><i class="cel validado"></i> Validado <i class="cel iniciado" style="--p:50%"></i> En curso <i class="cel pendiente"></i> Pendiente</p></div><div>${sec(
      "Situación",
      kv([
        ["Estado", `<b>${esc(T.ESTADOS[x.estado - 1])}</b>`],
        ["Avance", x.avance + " %"],
        [
          "Presupuesto",
          (x.comp || {}).aprobado
            ? bs(pr.final) +
              (Math.abs(pr.final - x.comp.aprobado.total) > 0.009
                ? `<br><small>Aprobado ${bs(x.comp.aprobado.total)}, más órdenes de cambio</small>`
                : "")
            : bs(pr.final) + " sin aprobar",
        ],
        ["Recibido y aceptado", bs(O.ejecutado(p.id))],
        [
          "Gastos de obra",
          (l => (l.length ? `<a href="#p-${esc(p.id)}-gastos">${bs(GASTOS.suma(l))}</a>` : "Sin registros"))(
            GASTOS.vivos(p.id).filter(g => g.total)
          ),
        ],
        ["Inicio y fin", `${f10(p.inicio)} a ${f10(p.fin)}${O.atrasado(x) ? " <b>Atrasada</b>" : ""}`],
      ])
    )}${(a => (a.length ? `<ul class="lista">${a.map(([t, ir, r]) => `<li><button data-ir="${esc(ir)}" class="${r ? "riesgo" : ""}"><b>${esc(t)}</b></button></li>`).join("")}</ul>` : ""))(pendientes(x))}</div></div>` +
    sec(
      "Datos del proyecto",
      kv([
        ["Cliente", esc(p.cliente)],
        ["Teléfono", esc(p.telefono)],
        ["Dirección", esc([p.direccion, p.municipio, p.zona].filter(Boolean).join(", "))],
        [
          "Ubicación",
          p.lat
            ? `<a href="https://www.google.com/maps?q=${+p.lat},${+p.lon}" target="_blank" rel="noopener">${+p.lat}, ${+p.lon}</a>`
            : "",
        ],
        ["Instalación", `${esc(p.tipo)}, ${num(p.kwp)} kWp`],
        ["Paneles", D.n_pan ? `${num(D.n_pan)} de ${num(D.pan_w)} Wp ${esc(p.panel || "")}` : ""],
        ["Inversor", esc(p.inversor)],
        ["Almacenamiento", +p.bateria_kwh ? num(p.bateria_kwh) + " kWh" : "Sin baterías"],
        ["Tensión", esc(p.tension)],
        ["Responsable técnico", esc(p.responsable) + (p.registro ? " · Reg. " + esc(p.registro) : "")],
        ["Supervisor", esc(p.supervisor)],
        ["Identificación del cliente", p.tieneCI ? "Registrada" : "Sin registrar"],
        ["Aprobación CRE", esc(p.aprobacion_cre)],
        ["Autorización de conexión", p.autoriza_cre ? `${esc(p.autoriza_cre.ref)} (${f10(p.autoriza_cre.fecha)})` : ""],
        ["Contrato en ASMS", esc(p.contrato)],
      ]),
      boton("Identificación", "identcli", [p.id], "", "proyectos") +
        (S.owner && p.tieneCI ? acc("Ver identificación", "verci", ["C-" + p.id]) : "") +
        boton("Trámite CRE", "cre", [p.id], "", "proyectos") +
        acc("Ficha de emergencia", "pdfemergencia", [p.id]) +
        boton("Editar datos", "proyecto", [p.id], "pri", "proyectos") +
        (x.estado === 14
          ? acc("Cerrar expediente", "cerrarproy", [p.id], "pri", "proyectos")
          : p.cerrado && S.rol === "ADMIN"
            ? boton("Reabrir expediente", "reabrir", [p.id])
            : "")
    )
  );
};
