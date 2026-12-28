/**
 * Formularios · documentos y datos del proyecto presentado.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { agregarArchivo } from "../base/archivos.js";
import { De, G, S } from "../base/estado.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { hoy } from "../servicios/fechas.js";
import { nomGente } from "../servicios/personal.js";

/* ---------- documentos y datos del proyecto presentado ---------- */
F.documento = pid => ({
  titulo: "Cargar documentos",
  campos: [
    {
      k: "tipo",
      l: "Tipo",
      t: "sel",
      req: 1,
      op: [
        "Proyecto presentado a la CRE",
        "Plano o unifilar",
        "Ficha técnica",
        "Aprobación de la distribuidora",
        "Memoria estructural",
        "Factura o remito",
        "Garantía",
        "Otro",
      ],
      def: "Proyecto presentado a la CRE",
    },
    { k: "arch", l: "Archivos PDF o imagen", t: "archivo", acepta: "application/pdf,image/*", varios: 1, req: 1 },
    { k: "desc", l: "Descripción", ancho: 1 },
  ],
  async guardar(v) {
    for (const f of v.arch) await agregarArchivo("documentos", f, { proyectoId: pid, tipo: v.tipo, desc: v.desc, ref: "" });
  },
});

export const camposVars = (ks, extra = {}) =>
  ks.map(k => {
    const v = T.VARS.find(x => x[0] === k);
    return { k, l: v[1], u: v[2], t: "num", ayuda: v[4], ...extra };
  });

F.datospro = pid => {
  const p = G("proyectos", pid),
    e = G("extracciones", pid) || {};
  const g = {};
  T.VARS.forEach(v => (g[v[3]] = g[v[3]] || []).push(v[0]));
  const campos = [];
  for (const k in g) campos.push({ t: "titulo", l: k }, ...camposVars(g[k]));
  campos.push(
    { t: "titulo", l: "Especificaciones" },
    ...[
      "paneles",
      "inversores",
      "baterias",
      "protecciones",
      "conductores",
      "canalizaciones",
      "estructura",
      "tierra",
      "ubicacion",
    ].map(k => ({
      k: "t_" + k,
      l: {
        paneles: "Paneles",
        inversores: "Inversores",
        baterias: "Baterías",
        protecciones: "Protecciones eléctricas",
        conductores: "Conductores",
        canalizaciones: "Canalizaciones",
        estructura: "Estructura",
        tierra: "Puesta a tierra",
        ubicacion: "Ubicación de tableros y equipos",
      }[k],
      t: "area",
      filas: 2,
    })),
    { k: "t_faltantes", l: "Observaciones y datos faltantes", t: "area" }
  );
  const val = { ...(p.pro || {}) };
  for (const k in e.textos || {}) val["t_" + k] = e.textos[k];
  return {
    titulo: "Datos del proyecto presentado",
    intro: "Corregir contra el PDF original. Al guardar, la validación anterior queda sin efecto.",
    valores: val,
    campos,
    async guardar(v) {
      const pro = {},
        tx = {};
      for (const k in v) k.startsWith("t_") ? (tx[k.slice(2)] = v[k]) : (pro[k] = v[k]);
      // Primero queda sin efecto la validación: el servidor no admite cambiar datos validados.
      await guardar("extracciones", { ...e, id: pid, proyectoId: pid, textos: tx, validado: null });
      await guardar("proyectos", {
        ...p,
        pro,
        kwp: pro.n_pan && pro.pan_w ? N.r2((pro.n_pan * pro.pan_w) / 1000) : p.kwp,
        bateria_kwh: pro.n_bat !== null && pro.kwh_bat !== null ? N.r2(pro.n_bat * pro.kwh_bat) : p.bateria_kwh,
      });
    },
  };
};

F.validarext = pid => {
  const p = G("proyectos", pid);
  return {
    titulo: "Validar datos del proyecto",
    intro:
      "La lectura automática no es una aprobación técnica. Al validar, un profesional responsable declara que comparó cada dato con el documento original.",
    boton: "Validar",
    campos: [
      { k: "nombre", l: "Profesional responsable", req: 1, def: p.responsable, lista: nomGente() },
      { k: "registro", l: "Registro profesional", req: 1, def: p.registro },
      { k: "ok", l: "Comparé los datos con el PDF original", t: "chk" },
    ],
    async guardar(v) {
      if (!v.ok) return "Hay que confirmar la comparación con el original.";
      const f = ["n_pan", "pan_w", "n_str", "n_inv", "kw_inv"].filter(k => N.vacio((p.pro || {})[k]));
      if (f.length) return "Faltan datos básicos: " + f.map(k => T.VARS.find(x => x[0] === k)[1]).join(", ");
      // Una instalación aislada no se presenta a la distribuidora: alcanza con su plano o unifilar.
      const aislada = p.tipo === "Off-grid",
        sirve = ["Proyecto presentado a la CRE", ...(aislada ? ["Plano o unifilar"] : [])];
      if (!De("documentos", pid).some(d => sirve.includes(d.tipo) && !d.anulada))
        return aislada ? "Falta cargar el plano o unifilar del proyecto." : "Falta cargar el PDF presentado a la CRE.";
      await guardar("extracciones", {
        ...(G("extracciones", pid) || {}),
        id: pid,
        proyectoId: pid,
        validado: { nombre: v.nombre, registro: v.registro, por: S.uid, fecha: hoy() },
      });
    },
  };
};
