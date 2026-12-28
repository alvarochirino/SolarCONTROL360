/**
 * Datos calculados de un proyecto: contexto, cómputo, presupuesto y compras.
 */
import { B } from "../enlaces.js";
import { contextoDeObra, idHito } from "@sc360/compartido/expediente.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De, G, L } from "../base/estado.js";
import { aviso } from "../base/interfaz.js";
import { catalogo, stock } from "./almacen.js";
import { cfg } from "./configuracion.js";
import { hoy } from "./fechas.js";

/* ---------- contexto de un proyecto ---------- */
export const hid = idHito;

export const ctx = pid => {
  const p = G("proyectos", pid);
  return p
    ? contextoDeObra(
        p,
        {
          hitos: De("hitos", pid),
          fotos: De("fotos", pid),
          ext: G("extracciones", pid),
          insp: G("inspecciones", pid),
          comp: G("computos", pid),
          compras: De("compras", pid),
          segs: De("seguridad", pid),
          lotos: De("loto", pid),
          pruebas: De("pruebas", pid),
          obs: De("observaciones", pid),
          cambios: De("cambios", pid),
          actas: De("actas", pid),
        },
        cfg().pesos,
        hoy()
      )
    : null;
};

export const fuentesDe = pid => {
  const p = G("proyectos", pid),
    i = G("inspecciones", pid) || {},
    c = G("computos", pid) || {};
  const md = { ...(i.medidas || {}) },
    es = (i.techo || {}).estructura;
  if (N.vacio(md.correa) && es) {
    if (/madera/i.test(es)) md.correa = 2;
    else if (/met[aá]l|acero/i.test(es)) md.correa = 1;
  }
  return N.fuentes(p.pro, md, c.dis);
};

export function lineas(pid) {
  const c = G("computos", pid) || {},
    st = stock(pid);
  let r;
  if (c.aprobado && c.congelado)
    r = c.congelado.map(l => {
      const o = { ...l };
      o.disp = l.cat === "MO" ? 0 : Math.max(0, st[l.cod] || 0);
      return o;
    });
  else r = N.computo(catalogo(), fuentesDe(pid), c.ajustes, st, c.reserva ?? cfg().reserva);
  for (const k of De("cambios", pid))
    if (k.paso >= 6 && !k.rechazado)
      for (const i of k.items || []) {
        const l = r.find(l => l.cod === i.cod);
        if (l) {
          l.req = N.r2(l.req + i.cant);
          l.cambio = N.r2((l.cambio || 0) + i.cant);
        }
      }
  for (const l of r) {
    l.usaStock = Math.min(l.disp, l.req);
    l.falta = N.r2(l.req - l.usaStock);
    l.sub = N.r2(l.req * (l.precio || 0));
    l.compra = N.r2(l.falta * (l.precio || 0));
  }
  return r;
}

export const presup = (pid, ls) => {
  const c = G("computos", pid) || {},
    g = cfg();
  return N.presupuesto(ls || lineas(pid), { impuesto: c.impuesto ?? g.impuesto, contingencia: c.contingencia ?? g.contingencia });
};

export const ejecutado = pid =>
  N.r2(
    De("compras", pid).reduce(
      (a, c) =>
        a +
        (c.recepciones || [])
          .filter(r => r.resultado !== "Rechazo")
          .reduce((s, r) => s + r.items.reduce((q, i) => q + i.ok * (i.precio || 0), 0), 0),
      0
    )
  );

export const pedido = pid => {
  const r = {};
  De("compras", pid)
    .filter(c => !c.rechazada && c.paso < 7)
    .forEach(c =>
      c.items.forEach(i => {
        r[i.cod] = N.r2((r[i.cod] || 0) + Math.max(0, i.cant - (i.ok || 0)));
      })
    );
  return r;
};

export const atrasado = x => x.estado < 14 && x.p.fin && x.p.fin < hoy();

export const visibles = () =>
  L("proyectos")
    .filter(p => !p.archivado && B.veProyecto(p))
    .sort((a, b) => String(b.creadoEn).localeCompare(a.creadoEn));

/* ---------- inspección, techo y sombras ---------- */
export const insp = pid => G("inspecciones", pid) || { id: pid, proyectoId: pid, sombras: [] };

/* ---------- diseño definitivo y cómputo ---------- */
export const comp = pid => G("computos", pid) || { id: pid, proyectoId: pid, version: 1, ajustes: {}, dis: {} };

export const libre = pid => {
  if (comp(pid).aprobado) {
    aviso("El cómputo está aprobado. Crear una versión nueva para modificarlo.", 1);
    return false;
  }
  return true;
};

/* ---------- compras y recepción ---------- */
export const porPedir = pid => {
  const y = pedido(pid);
  return lineas(pid)
    .filter(l => l.cat !== "MO")
    .map(l => ({ ...l, pedir: N.r2(l.falta - (y[l.cod] || 0)) }))
    .filter(l => l.pedir > 0);
};
