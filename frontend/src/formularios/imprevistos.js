/**
 * Formularios · incidentes, daños y riesgos.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { subirFotos } from "../base/archivos.js";
import { De, G, S } from "../base/estado.js";
import { nid } from "../base/formato.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { hora, hoy } from "../servicios/fechas.js";
import { nomGente } from "../servicios/personal.js";

F.incidente = (pid, id) => {
  const i = id ? G("incidentes", id) : { fecha: hoy(), hora: hora(), estado: "Abierto" };
  return {
    titulo: id ? "Seguimiento del incidente" : "Registrar incidente",
    valores: i,
    campos: [
      { k: "clase", l: "Clasificación", t: "sel", op: T.INCIDENTES, req: 1 },
      { k: "severidad", l: "Severidad", t: "sel", op: ["Baja", "Media", "Alta", "Crítica"], req: 1 },
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "hora", l: "Hora", t: "time", req: 1 },
      { k: "ubicacion", l: "Ubicación" },
      { k: "personas", l: "Personal involucrado" },
      { k: "desc", l: "Descripción", t: "area", req: 1 },
      { k: "medidas", l: "Medidas correctivas", t: "area" },
      { k: "responsable", l: "Responsable de la corrección", lista: nomGente() },
      { k: "limite", l: "Fecha límite", t: "date" },
      { k: "estado", l: "Estado", t: "sel", op: ["Abierto", "En corrección", "Resuelto"], req: 1 },
      { k: "resuelto", l: "Fecha de resolución", t: "date" },
      { k: "fotos", l: "Fotografías", t: "fotos" },
    ],
    async guardar(v) {
      if (v.estado === "Resuelto" && (!v.resuelto || !v.medidas)) return "Para resolver, registrar medidas y fecha.";
      const k = id || nid("INC");
      await subirFotos(v.fotos, { proyectoId: pid, cat: "INCIDENTES", ref: k, desc: v.clase });
      delete v.fotos;
      await guardar("incidentes", { ...i, ...v, id: k, proyectoId: pid });
    },
  };
};

F.dano = (pid, id) => {
  const i = id ? G("danos", id) : { fecha: hoy(), estado: "Abierto" };
  return {
    titulo: "Daño a equipo o material",
    valores: i,
    campos: [
      { k: "equipo", l: "Equipo o material afectado", req: 1 },
      { k: "serie", l: "Identificación o serie", lista: De("equipos", pid).map(e => e.serie) },
      { k: "causante", l: "Origen", t: "sel", op: T.CAUSAS, req: 1 },
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "detecto", l: "Detectó", req: 1, lista: nomGente() },
      { k: "valor", l: "Valor estimado", u: "Bs", t: "num" },
      { k: "desc", l: "Descripción del daño", t: "area", req: 1 },
      { k: "causa", l: "Posible causa", t: "area" },
      { k: "medida", l: "Medida correctiva", t: "area" },
      { k: "repone", l: "Responsable de reposición" },
      { k: "estado", l: "Estado", t: "sel", op: ["Abierto", "En reposición", "Resuelto"], req: 1 },
      { k: "fotos", l: "Fotografías", t: "fotos" },
    ],
    async guardar(v) {
      if (v.estado === "Resuelto" && !v.medida) return "Registrar la medida correctiva.";
      const k = id || nid("DAN");
      await subirFotos(v.fotos, { proyectoId: pid, cat: "INCIDENTES", ref: k, desc: "Daño: " + v.equipo });
      delete v.fotos;
      await guardar("danos", { ...i, ...v, id: k, proyectoId: pid });
      const e = De("equipos", pid).find(e => e.serie && e.serie === v.serie);
      if (e && !id)
        await guardar("equipos", {
          ...e,
          estado: "Dañado",
          historial: [...(e.historial || []), { f: hoy(), t: "Daño: " + v.desc, por: S.uid }],
        });
    },
  };
};

const RECO = {
  "Niños manipulando equipos": "Colocar barrera física y avisar al responsable del inmueble.",
  "Materiales almacenados sin protección": "Trasladar a un lugar cubierto y elevado del piso.",
  "Cables expuestos": "Canalizar o proteger el tramo y señalizar.",
  "Inversor sin ventilación adecuada": "Respetar las distancias libres del manual del fabricante.",
  "Baterías accesibles a terceros": "Instalar cerramiento con ventilación y acceso restringido.",
  Filtraciones: "Detener fijaciones en la zona y revisar impermeabilización.",
  "Canalizaciones expuestas": "Fijar y proteger mecánicamente el recorrido.",
  "Herramientas abandonadas": "Retirar y controlar la devolución.",
  "Equipos sin protección mecánica": "Instalar protección contra golpes.",
  "Vegetación que puede afectar la instalación": "Solicitar poda a su propietario, con el permiso que corresponda.",
};

F.preventivo = (pid, id) => {
  const i = id ? G("preventivos", id) : { fecha: hoy(), estado: "Abierto" };
  return {
    titulo: "Riesgo a futuro y orden de corrección",
    valores: i,
    campos: [
      { k: "tipo", l: "Situación", t: "sel", op: [...T.PREVENTIVOS, "Otra"], req: 1 },
      { k: "ubicacion", l: "Ubicación", req: 1 },
      { k: "fecha", l: "Fecha", t: "date" },
      { k: "desc", l: "Descripción", t: "area" },
      { k: "orden", l: "Orden de corrección", t: "area", ayuda: "Vacío = se usa la recomendación estándar de la situación" },
      { k: "responsable", l: "Responsable", req: 1 },
      { k: "limite", l: "Fecha límite", t: "date" },
      { k: "estado", l: "Estado", t: "sel", op: ["Abierto", "Corregido"], req: 1 },
      { k: "fotos", l: "Fotografías", t: "fotos" },
    ],
    async guardar(v) {
      const k = id || nid("PRE");
      v.orden = v.orden || RECO[v.tipo] || "";
      if (!v.orden) return "Escribir la orden de corrección.";
      await subirFotos(v.fotos, { proyectoId: pid, cat: "INCIDENTES", ref: k, desc: v.tipo });
      delete v.fotos;
      await guardar("preventivos", { ...i, ...v, id: k, proyectoId: pid });
    },
  };
};
