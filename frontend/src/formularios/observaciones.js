/**
 * Formularios · observaciones.
 */
import { subirFotos } from "../base/archivos.js";
import { G, S } from "../base/estado.js";
import { nid } from "../base/formato.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { hoy } from "../servicios/fechas.js";
import { nomGente } from "../servicios/personal.js";

F.observacion = (pid, id, texto) => {
  const o = id
    ? G("observaciones", id)
    : {
        texto: texto || "",
        origen: texto ? "Cliente" : S.rol === "TECNICO" ? "Instalador" : "Supervisor",
        estado: "Abierta",
        fecha: hoy(),
      };
  return {
    titulo: "Observación de entrega",
    valores: o,
    campos: [
      { k: "texto", l: "Observación", t: "area", req: 1 },
      { k: "origen", l: "Origen", t: "sel", op: ["Supervisor", "Instalador", "Cliente", "Distribuidora", "Seguridad"], req: 1 },
      { k: "responsable", l: "Responsable", req: 1, lista: nomGente() },
      { k: "limite", l: "Fecha límite", t: "date", req: 1 },
      { k: "estado", l: "Estado", t: "sel", op: ["Abierta", "Resuelta"], req: 1 },
      { k: "solucion", l: "Cómo se resolvió", t: "area" },
      { k: "fotos", l: "Fotografías", t: "fotos" },
    ],
    async guardar(v) {
      if (v.estado === "Resuelta" && !v.solucion) return "Describir cómo se resolvió.";
      const k = id || nid("OBS");
      await subirFotos(v.fotos, { proyectoId: pid, cat: "PROVISIONAL", ref: k, desc: v.texto.slice(0, 80) });
      delete v.fotos;
      await guardar("observaciones", { ...o, ...v, id: k, proyectoId: pid });
    },
  };
};
