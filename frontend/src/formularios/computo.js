/**
 * Formularios · diseño y cómputo.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, S } from "../base/estado.js";
import { esc, num } from "../base/formato.js";
import { aviso } from "../base/interfaz.js";
import { puede } from "../base/permisos.js";
import { A, F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { catalogo } from "../servicios/almacen.js";
import { cfg } from "../servicios/configuracion.js";
import { comp, fuentesDe, libre, lineas, presup } from "../servicios/expediente.js";
import { hoy } from "../servicios/fechas.js";

F.diseno = pid => {
  if (!libre(pid)) return;
  const f = fuentesDe(pid),
    g = {};
  T.VARS.forEach(v => (g[v[3]] = g[v[3]] || []).push(v));
  const campos = [],
    val = {};
  for (const k in g) {
    campos.push({ t: "titulo", l: k });
    for (const v of g[k]) {
      val[v[0]] = f.D[v[0]];
      campos.push({ k: v[0], l: v[1], u: v[2], t: "num", ayuda: `Hoy: ${f.origen[v[0]]}${v[4] ? ". " + v[4] : ""}` });
    }
  }
  return {
    titulo: "Diseño definitivo",
    intro: "Se parte de la inspección y, donde no se midió, del proyecto. Sólo se guarda como «Diseño» lo que cambie aquí.",
    valores: val,
    campos,
    async guardar(v) {
      const dis = {};
      for (const k in v) if (!N.vacio(v[k]) && v[k] !== f.I[k]) dis[k] = v[k];
      await guardar("computos", { ...comp(pid), dis, diseno: null });
    },
  };
};

F.aprobardiseno = pid => {
  const f = fuentesDe(pid),
    v = N.verificar(f.D, cfg()).filter(x => !x.ok);
  return {
    titulo: "Aprobar diseño definitivo",
    boton: "Aprobar diseño",
    intro:
      (f.faltan.length ? `<p>Faltan datos: ${f.faltan.map(k => esc(T.VARS.find(x => x[0] === k)[1])).join(", ")}.</p>` : "") +
      (v.length ? `<p>Fuera del criterio: ${v.map(x => esc(`${x.n} ${num(x.x)}${x.u} (${x.crit})`)).join("; ")}.</p>` : ""),
    campos: [
      { k: "nombre", l: "Profesional que aprueba", req: 1, def: G("proyectos", pid).responsable },
      { k: "registro", l: "Registro profesional", req: 1, def: G("proyectos", pid).registro },
      {
        k: "nota",
        l: v.length ? "Justificación técnica de los valores fuera de criterio" : "Nota",
        t: "area",
        req: v.length ? 1 : 0,
      },
    ],
    async guardar(o) {
      if (f.faltan.length) return "No se puede aprobar con datos faltantes.";
      await guardar("computos", { ...comp(pid), diseno: { ...o, por: S.uid, fecha: hoy(), dif: f.dif.length } });
    },
  };
};

F.linea = (pid, cod) => {
  if (!libre(pid)) return;
  const c = comp(pid),
    a = (c.ajustes || {})[cod] || {},
    l = lineas(pid).find(x => x.cod === cod),
    pr = puede("precios") || puede("computo");
  return {
    titulo: l.desc,
    intro: l.formula
      ? `<p>Fórmula: <code>${esc(l.formula)}</code></p><p>${l.manual ? "Cantidad fijada a mano." : esc(l.sustento || l.error)}</p>`
      : "<p>Este material no tiene fórmula. La cantidad se ingresa con su sustento.</p>",
    valores: a,
    campos: [
      { k: "cant", l: "Cantidad fijada a mano", u: l.u, t: "num", ayuda: l.formula ? "Vacío = usar la fórmula" : "" },
      {
        k: "desp",
        l: "Desperdicio técnico",
        u: "%",
        t: "num",
        ayuda: `Vacío = ${num((catalogo().find(m => m.cod === cod) || {}).desp)} % del catálogo`,
      },
      {
        k: "sustento",
        l: "Sustento técnico de la cantidad",
        t: "area",
        ayuda: "Obligatorio si la cantidad es manual o se excluye",
      },
      { k: "excluido", l: "No se necesita en este proyecto", t: "chk" },
      ...(pr
        ? [
            { k: "precio", l: "Precio unitario", u: "Bs", t: "num" },
            { k: "proveedor", l: "Proveedor" },
          ]
        : []),
      { k: "marca", l: "Marca" },
      { k: "modelo", l: "Modelo" },
      { k: "obs", l: "Observaciones", t: "area" },
    ],
    async guardar(v) {
      if ((!N.vacio(v.cant) || v.excluido) && !v.sustento) return "Escribir el sustento técnico.";
      if (v.cant < 0 || v.precio < 0) return "No se admiten valores negativos.";
      const k = comp(pid);
      await guardar("computos", { ...k, ajustes: { ...(k.ajustes || {}), [cod]: { ...a, ...v } } });
    },
  };
};

F.presupuesto = pid => {
  if (!libre(pid)) return;
  const c = comp(pid),
    g = cfg();
  return {
    titulo: "Parámetros del presupuesto",
    valores: {
      impuesto: c.impuesto ?? g.impuesto,
      contingencia: c.contingencia ?? g.contingencia,
      reserva: c.reserva ?? g.reserva,
    },
    campos: [
      { k: "impuesto", l: "Impuestos sobre el subtotal", u: "%", t: "num" },
      { k: "contingencia", l: "Contingencia", u: "%", t: "num" },
      {
        k: "reserva",
        l: "Reserva adicional de materiales",
        u: "%",
        t: "num",
        ayuda: "Se suma al desperdicio técnico de materiales, no a equipos ni herramientas",
      },
    ],
    async guardar(v) {
      await guardar("computos", { ...comp(pid), ...v });
    },
  };
};

A.aprobarcomputo = async pid => {
  const c = comp(pid),
    ls = lineas(pid),
    pr = presup(pid, ls);
  if (!c.diseno) return aviso("Primero se aprueba el diseño definitivo.", 1);
  if (pr.sinSustento) return aviso(`${pr.sinSustento} línea(s) sin sustento o con datos faltantes.`, 1);
  if (pr.sinPrecio) return aviso(`${pr.sinPrecio} material(es) requeridos sin precio.`, 1);
  const cong = ls
    .filter(l => l.req > 0)
    .map(
      ({
        cod,
        cat,
        desc,
        u,
        marca,
        modelo,
        spec,
        formula,
        proveedor,
        obs,
        desp,
        qP,
        qI,
        base,
        req,
        sustento,
        manual,
        precio,
      }) => ({
        cod,
        cat,
        desc,
        u,
        marca,
        modelo,
        spec,
        formula,
        proveedor,
        obs,
        desp,
        qP,
        qI,
        base,
        req,
        sustento,
        manual: !!manual,
        precio,
      })
    );
  await guardar(
    "computos",
    {
      ...c,
      congelado: cong,
      aprobado: { por: S.uid, fecha: hoy(), version: c.version || 1, total: pr.final },
      versiones: [...(c.versiones || []), { v: c.version || 1, fecha: hoy(), total: pr.final, por: S.uid }],
    },
    "Aprobación de cómputo"
  );
  aviso(`Cómputo v${c.version || 1} aprobado`);
};

F.nuevaversion = pid => ({
  titulo: "Nueva versión del cómputo",
  intro: "La versión aprobada queda en el historial. La nueva requiere aprobación.",
  campos: [{ k: "motivo", l: "Motivo", t: "area", req: 1 }],
  async guardar(v) {
    const c = comp(pid);
    await guardar(
      "computos",
      { ...c, version: (c.version || 1) + 1, aprobado: null, congelado: null, motivo: v.motivo },
      v.motivo
    );
  },
});

A.sincompras = async pid => {
  const f = lineas(pid).filter(l => l.falta > 0 && l.cat !== "MO" && l.cat !== "HE" && l.cat !== "SE");
  if (!comp(pid).aprobado) return aviso("Primero se aprueba el cómputo.", 1);
  if (f.length) return aviso(`Faltan ${f.length} materiales en almacén: corresponde comprar.`, 1);
  await guardar("computos", { ...comp(pid), sinCompras: { por: S.uid, fecha: hoy() } });
};
