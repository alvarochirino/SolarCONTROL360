/**
 * Formularios · herramientas.
 */
import { G } from "../base/estado.js";
import { nid } from "../base/formato.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { catalogo } from "../servicios/almacen.js";
import { hoy } from "../servicios/fechas.js";
import { nomGente } from "../servicios/personal.js";

F.herramienta = pid => ({
  titulo: "Entregar herramienta",
  valores: { fecha: hoy(), cant: 1 },
  campos: [
    {
      k: "nombre",
      l: "Herramienta o equipo",
      req: 1,
      lista: catalogo()
        .filter(m => m.cat === "HE" || m.cat === "SE")
        .map(m => m.desc),
    },
    { k: "serie", l: "Código o serie" },
    { k: "cant", l: "Cantidad", t: "num", req: 1 },
    { k: "responsable", l: "Responsable", req: 1, lista: nomGente() },
    { k: "fecha", l: "Fecha de entrega", t: "date", req: 1 },
    { k: "prevista", l: "Devolución prevista", t: "date" },
    { k: "estado", l: "Estado al entregar" },
  ],
  async guardar(v) {
    await guardar("herramientas", { ...v, id: nid("HER"), proyectoId: pid });
  },
});

F.devolver = id => {
  const h = G("herramientas", id);
  return {
    titulo: "Devolver " + h.nombre,
    valores: { devuelta: hoy() },
    campos: [
      { k: "devuelta", l: "Fecha", t: "date", req: 1 },
      { k: "estadoDev", l: "Estado al devolver", t: "sel", op: ["Buen estado", "Desgaste normal", "Dañada", "Perdida"], req: 1 },
      { k: "obsDev", l: "Observaciones", t: "area" },
    ],
    async guardar(v) {
      if (["Dañada", "Perdida"].includes(v.estadoDev) && !v.obsDev) return "Describir lo ocurrido.";
      await guardar("herramientas", { ...h, ...v });
    },
  };
};
