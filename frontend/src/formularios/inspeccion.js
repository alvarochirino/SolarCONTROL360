/**
 * Formularios · inspección, techo y sombras.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { agregarArchivo, subirFotos } from "../base/archivos.js";
import { S } from "../base/estado.js";
import { esc, nid } from "../base/formato.js";
import { aviso } from "../base/interfaz.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { camposVars } from "./documentos.js";
import { insp } from "../servicios/expediente.js";
import { SN, hora, hoy } from "../servicios/fechas.js";
import { nomGente } from "../servicios/personal.js";

F.inspgeneral = pid => {
  const i = insp(pid);
  return {
    titulo: "Inspección general",
    valores: { fecha: hoy(), ...(i.general || {}), ...(i.medidas || {}) },
    campos: [
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "tecnico", l: "Inspeccionó", req: 1, lista: nomGente() },
      {
        k: "cubierta",
        l: "Tipo de cubierta",
        t: "sel",
        op: [
          "Calamina trapezoidal",
          "Calamina ondulada",
          "Teja cerámica",
          "Losa de hormigón",
          "Policarbonato",
          "Fibrocemento",
          "Estructura en suelo",
          "Otra",
        ],
        req: 1,
      },
      { k: "material", l: "Material del techo" },
      { k: "pendiente", l: "Pendiente", u: "°", t: "num" },
      {
        k: "orientacion",
        l: "Orientación",
        t: "sel",
        op: ["Norte", "Noreste", "Este", "Sureste", "Sur", "Suroeste", "Oeste", "Noroeste", "Plana"],
        req: 1,
      },
      { k: "superficie", l: "Superficie disponible", u: "m²", t: "num", req: 1 },
      { k: "conservacion", l: "Estado de conservación", t: "sel", op: ["Bueno", "Regular", "Malo"], req: 1 },
      { k: "acceso", l: "Accesibilidad" },
      { k: "altura", l: "Altura de instalación", u: "m", t: "num", req: 1 },
      { k: "ub_inv", l: "Ubicación del inversor" },
      { k: "ub_bat", l: "Ubicación de baterías" },
      { k: "ub_tab", l: "Ubicación del tablero eléctrico" },
      { t: "titulo", l: "Mediciones en sitio" },
      { t: "nota", l: "Dejar vacío lo que no se midió: se mantiene el dato del proyecto y queda señalado." },
      ...camposVars(["d_dc", "d_ac", "d_pt", "sep_apoyo", "filas", "n_pan"]).map(c =>
        c.k === "n_pan" ? { ...c, l: "Paneles que caben realmente" } : c
      ),
      { k: "obs", l: "Observaciones", t: "area" },
      { k: "fotos", l: "Fotografías del inmueble", t: "fotos" },
    ],
    async guardar(v) {
      const m = {};
      for (const k of ["d_dc", "d_ac", "d_pt", "sep_apoyo", "filas", "n_pan"]) {
        m[k] = v[k];
        delete v[k];
      }
      await subirFotos(v.fotos, { proyectoId: pid, cat: "INMUEBLE", ref: "inspeccion", desc: "Inspección general" });
      delete v.fotos;
      await guardar("inspecciones", { ...insp(pid), general: v, medidas: m });
    },
  };
};

F.techo = pid => {
  const i = insp(pid),
    t = i.techo || {},
    E = T.TECHO.estados,
    D = T.TECHO.grados;
  return {
    titulo: "Auditoría de techo",
    valores: { fecha: hoy(), ...t },
    intro: "Debe completarse antes de autorizar el montaje.",
    campos: [
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "tecnico", l: "Auditó", req: 1, lista: nomGente() },
      { k: "estructura", l: "Tipo de estructura de cubierta", req: 1 },
      { k: "soporte", l: "Material de soporte" },
      { k: "correas", l: "Estado de correas", t: "sel", op: E, req: 1 },
      { k: "vigas", l: "Estado de vigas", t: "sel", op: E, req: 1 },
      { k: "separacion", l: "Separación entre apoyos", u: "m", t: "num" },
      { k: "espesor", l: "Espesor y dimensiones verificadas" },
      { k: "corrosion", l: "Corrosión", t: "sel", op: D, req: 1 },
      { k: "filtraciones", l: "Filtraciones", t: "sel", op: D, req: 1 },
      { k: "fisuras", l: "Fisuras", t: "sel", op: D, req: 1 },
      { k: "deformaciones", l: "Deformaciones", t: "sel", op: D, req: 1 },
      { k: "fijaciones", l: "Fijaciones existentes" },
      { k: "capacidad", l: "Capacidad estructural", t: "sel", op: ["Documentada", "Pendiente de verificar"], req: 1 },
      { k: "accesos", l: "Puntos seguros de acceso" },
      { k: "circulacion", l: "Condiciones para circular" },
      { k: "desprendimiento", l: "Riesgo de desprendimiento", t: "sel", op: ["Bajo", "Medio", "Alto"], req: 1 },
      { k: "refuerzo", l: "¿Necesita refuerzo estructural?", t: "sel", op: SN, req: 1 },
      { k: "obs", l: "Observaciones", t: "area" },
      {
        k: "dictamen",
        l: "Clasificación",
        t: "sel",
        op: T.TECHO.dictamen,
        ancho: 1,
        ayuda: "Si hay dudas estructurales, «Apto» queda pendiente hasta la validación técnica",
      },
      { k: "ftecho", l: "Fotos del techo", t: "fotos" },
      { k: "fcub", l: "Fotos de correas, vigas y apoyos", t: "fotos" },
    ],
    async guardar(v) {
      await subirFotos(v.ftecho, { proyectoId: pid, cat: "TECHO", ref: "techo", desc: "Auditoría de techo" });
      await subirFotos(v.fcub, { proyectoId: pid, cat: "CUBIERTA", ref: "techo", desc: "Estructura de cubierta" });
      delete v.ftecho;
      delete v.fcub;
      await guardar("inspecciones", { ...insp(pid), techo: { ...v, validacion: null } });
      const d = N.dudasTecho(v);
      if (d.length && ["APTO", "APTO_OBS"].includes(v.dictamen)) {
        aviso("El techo queda pendiente de validación estructural: " + d.join("; "), 1);
        return false;
      }
    },
  };
};

F.validartecho = pid => {
  const i = insp(pid),
    d = N.dudasTecho(i.techo);
  return {
    titulo: "Validación estructural",
    intro: "Puntos que debe resolver el profesional:<ul>" + d.map(x => `<li>${esc(x)}</li>`).join("") + "</ul>",
    boton: "Validar",
    campos: [
      { k: "nombre", l: "Profesional estructural", req: 1 },
      { k: "registro", l: "Registro profesional", req: 1 },
      { k: "sustento", l: "Cálculo, memoria o intervención que respalda la validación", t: "area", req: 1 },
      { k: "doc", l: "Documento de respaldo (PDF o imagen)", t: "archivo", acepta: "application/pdf,image/*", req: 1 },
    ],
    async guardar(v) {
      const a = await agregarArchivo("documentos", v.doc[0], {
        proyectoId: pid,
        tipo: "Memoria estructural",
        desc: "Respalda la validación del techo",
        ref: "techo",
      });
      const k = insp(pid);
      await guardar("inspecciones", {
        ...k,
        techo: {
          ...k.techo,
          validacion: { nombre: v.nombre, registro: v.registro, sustento: v.sustento, doc: a.id, por: S.uid, fecha: hoy() },
        },
      });
    },
  };
};

F.sombra = (pid, id) => {
  const s = (insp(pid).sombras || []).find(x => x.id === id);
  return {
    titulo: "Sombra u obstáculo",
    valores: s || { fecha: hoy(), hora: hora() },
    campos: [
      {
        k: "tipo",
        l: "Elemento",
        t: "sel",
        req: 1,
        op: ["Árbol", "Edificación próxima", "Antena", "Tanque de agua", "Chimenea", "Muro", "Estructura", "Otro"],
      },
      { k: "ubicacion", l: "Ubicación respecto a los paneles", req: 1 },
      { k: "fecha", l: "Fecha de observación", t: "date" },
      { k: "hora", l: "Hora de observación", t: "time" },
      { k: "extension", l: "Extensión de la sombra", u: "m", t: "num" },
      { k: "afecta", l: "Posible afectación", t: "sel", op: ["Ninguna", "Baja", "Media", "Alta"], req: 1 },
      {
        k: "accion",
        l: "Acción",
        t: "sel",
        op: ["Ninguna", "Solicitar poda", "Solicitar adecuación", "Reubicar paneles"],
        def: "Ninguna",
      },
      {
        k: "propietario",
        l: "Propietario del elemento",
        t: "sel",
        op: ["Cliente", "Vecino", "Municipio o vía pública", "Distribuidora", "Por determinar"],
      },
      {
        k: "permiso",
        l: "Permiso o autorización",
        ayuda: "Referencia del permiso. El técnico no está autorizado a intervenir árboles de terceros.",
      },
      { k: "obs", l: "Observaciones", t: "area" },
      { k: "fotos", l: "Fotografías", t: "fotos" },
    ],
    async guardar(v) {
      const nuevo = { ...(s || { id: nid("SOM") }), ...v };
      if (v.accion.startsWith("Solicitar") && !v.propietario) return "Indicar de quién es el elemento.";
      await subirFotos(v.fotos, { proyectoId: pid, cat: "SOMBRAS", ref: nuevo.id, desc: v.tipo + " · " + v.ubicacion });
      delete nuevo.fotos;
      const i = insp(pid);
      await guardar("inspecciones", { ...i, sombras: [...(i.sombras || []).filter(x => x.id !== nuevo.id), nuevo] });
    },
  };
};
