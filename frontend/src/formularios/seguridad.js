/**
 * Formularios · checklist y LOTO.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, S } from "../base/estado.js";
import { f10, nid } from "../base/formato.js";
import { aviso } from "../base/interfaz.js";
import { A, F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { hora, hoy } from "../servicios/fechas.js";
import { impedimentos, nomGente, opGente } from "../servicios/personal.js";

/* ---------- seguridad ---------- */
F.checklist = (pid, id) => {
  const c = id ? G("seguridad", id) : { fecha: hoy(), ambitos: ["A"], presentes: G("proyectos", pid).cuadrilla || [] };
  if (c.autorizado) {
    aviso("El checklist ya fue autorizado. Crear uno nuevo si cambian las condiciones.");
    return;
  }
  return {
    titulo: "Inspección previa de seguridad",
    valores: c,
    intro: "Vale para el día indicado. No reemplaza la competencia profesional, los procedimientos ni la supervisión.",
    campos: [
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "responsable", l: "Realizó la inspección", req: 1, lista: nomGente() },
      {
        k: "ambitos",
        l: "Trabajos previstos",
        t: "multi",
        op: [
          ["A", "En altura"],
          ["E", "Eléctrico"],
        ],
      },
      { k: "presentes", l: "Personas que trabajarán", t: "multi", op: opGente() },
      ...T.CHECK.map(([k, l, a, crit]) => ({
        k,
        l: l + (a === "A" ? " (altura)" : a === "E" ? " (eléctrico)" : ""),
        t: "tri",
        crit,
      })),
      { k: "obs", l: "Medidas adoptadas y observaciones", t: "area" },
    ],
    async guardar(v) {
      if (!v.presentes.length) return "Indicar quiénes trabajarán.";
      await guardar("seguridad", { ...(id ? c : {}), ...v, id: id || nid("SEG"), proyectoId: pid });
    },
  };
};

A.autorizar = async id => {
  const c = G("seguridad", id),
    b = impedimentos(c);
  if (b.length) return aviso("No se autoriza: " + b.join("; "), 1);
  await guardar("seguridad", { ...c, autorizado: { por: S.uid, fecha: new Date().toISOString() } }, "Autorización de trabajo");
  aviso("Trabajo autorizado para el " + f10(c.fecha));
};

F.loto = pid => ({
  titulo: "Seguridad eléctrica y bloqueo (LOTO)",
  valores: { fecha: hoy(), hora: hora() },
  intro:
    "<b>Los paneles generan tensión mientras reciben luz, aunque el resto del sistema esté desconectado.</b> Un circuito DC sólo se considera sin tensión después de medirlo.",
  campos: [
    {
      k: "hito",
      l: "Trabajo",
      t: "sel",
      req: 1,
      op: T.HITOS.filter(h => h.riesgo.includes("E")).map(h => [h.n, `${h.n}. ${h.nombre}`]),
    },
    { k: "circuito", l: "Circuito", req: 1, ayuda: "Ejemplo: string 1, salida AC del inversor" },
    { k: "tipo", l: "Tipo", t: "sel", op: ["DC paneles", "DC baterías", "AC"], req: 1 },
    {
      k: "estado",
      l: "Condición del circuito",
      t: "sel",
      op: ["Energizado", "En verificación", "Desenergizado y verificado"],
      req: 1,
    },
    { k: "tension", l: "Tensión medida", u: "V", t: "num" },
    { k: "instrumento", l: "Instrumento y serie" },
    { k: "fecha", l: "Fecha", t: "date", req: 1 },
    { k: "hora", l: "Hora", t: "time", req: 1 },
    { k: "responsable", l: "Responsable", req: 1, lista: nomGente() },
    ...T.LOTO.map(([k, l]) => ({ k, l, t: "chk" })),
    { k: "obs", l: "Observaciones", t: "area" },
  ],
  async guardar(v) {
    v.hito = +v.hito;
    if (v.estado.startsWith("Desen")) {
      if (!v.desconexion || !v.bloqueo || !v.etiqueta || !v.ausencia)
        return "Para declararlo desenergizado faltan desconexión, bloqueo, etiqueta o verificación.";
      if (N.vacio(v.tension) || !v.instrumento) return "Registrar la tensión medida y el instrumento.";
      if (Math.abs(v.tension) > 5) return "La tensión medida no corresponde a un circuito desenergizado.";
    }
    if (!v.fuentes || !v.autorizado) return "Identificar las fuentes de energía y contar con autorización es obligatorio.";
    await guardar("loto", { ...v, id: nid("LOT"), proyectoId: pid });
  },
});
