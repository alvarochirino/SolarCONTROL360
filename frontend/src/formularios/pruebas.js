/**
 * Formularios · pruebas.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { subirFotos } from "../base/archivos.js";
import { nid } from "../base/formato.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { fuentesDe } from "../servicios/expediente.js";
import { SN, hoy } from "../servicios/fechas.js";
import { nomGente } from "../servicios/personal.js";

/* ---------- pruebas, equipos, observaciones ---------- */
F.prueba = (pid, tipo) => {
  const t = T.PRUEBAS.find(x => x.k === tipo),
    D = fuentesDe(pid).D,
    sug = {};
  if (tipo === "voc" && D.isc)
    sug.nota = "Los límites se calculan con el Voc de placa, los paneles por string y la temperatura del momento.";
  return {
    titulo: t.nombre,
    valores: { fecha: hoy() },
    intro:
      t.cmp === "conforme"
        ? ""
        : "Los límites deben venir del fabricante, del diseño aprobado o de la norma aplicable. Sin fuente, la prueba no se da por cumplida. " +
          (sug.nota || ""),
    campos: [
      { k: "circuito", l: "Circuito o punto", ayuda: "Ejemplo: string 1, inversor 1" },
      ...(t.cmp === "conforme"
        ? [{ k: "conforme", l: "¿Conforme?", t: "sel", op: SN, req: 1 }]
        : [
            ...(t.cmp !== "max" ? [{ k: "min", l: "Límite mínimo", u: t.u, t: "num", req: 1 }] : []),
            ...(t.cmp !== "min" ? [{ k: "max", l: "Límite máximo", u: t.u, t: "num", req: 1 }] : []),
            { k: "medido", l: "Valor medido", u: t.u, t: "num", req: 1 },
          ]),
      { k: "fuente", l: "Fuente del criterio de aceptación", req: 1, ancho: 1, ayuda: "Ficha, plano o norma con su numeral" },
      { k: "instrumento", l: "Instrumento utilizado", req: t.cmp !== "conforme" },
      { k: "serieInst", l: "Identificación del instrumento", req: t.cmp !== "conforme" },
      { k: "calibra", l: "Calibración vigente hasta", t: "date" },
      { k: "responsable", l: "Responsable", req: 1, lista: nomGente() },
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "obs", l: "Observaciones", t: "area" },
      { k: "fotos", l: "Evidencia", t: "fotos" },
    ],
    async guardar(v) {
      if (v.calibra && v.calibra < v.fecha) return "La calibración del instrumento estaba vencida.";
      const id = nid("PRU");
      await subirFotos(v.fotos, { proyectoId: pid, cat: "PRUEBAS", ref: id, desc: t.nombre });
      delete v.fotos;
      await guardar("pruebas", { ...v, id, proyectoId: pid, tipo, u: t.u });
    },
  };
};
