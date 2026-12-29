/**
 * Formularios · parámetros, zonas y pesos.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { cfg } from "../servicios/configuracion.js";

F.config = () => ({
  titulo: "Parámetros generales",
  valores: cfg(),
  campos: [
    { k: "empresa", l: "Empresa", req: 1 },
    { k: "nit", l: "NIT" },
    { k: "direccion", l: "Dirección" },
    { k: "telefono", l: "Teléfono" },
    { t: "titulo", l: "Presupuesto" },
    { k: "impuesto", l: "Impuestos", u: "%", t: "num" },
    { k: "contingencia", l: "Contingencia", u: "%", t: "num" },
    { k: "reserva", l: "Reserva de materiales", u: "%", t: "num" },
    { t: "titulo", l: "Compras en obra" },
    {
      k: "compraDirecta",
      l: "Un técnico compra sin pedir autorización hasta",
      u: "Bs",
      t: "num",
      ayuda: "0 = toda compra necesita un pedido autorizado",
    },
    { t: "titulo", l: "Criterios de revisión del diseño" },
    { k: "dcac", l: "Relación DC/AC máxima", t: "num" },
    { k: "cdc", l: "Caída de tensión DC máxima", u: "%", t: "num" },
    { k: "cac", l: "Caída de tensión AC máxima", u: "%", t: "num" },
  ],
  async guardar(v) {
    await guardar("config", { ...cfg(), ...v, id: "general" });
  },
});

F.zona = i => {
  const c = cfg(),
    z = N.vacio(i) ? {} : c.zonas[i];
  return {
    titulo: "Teléfonos por zona",
    valores: z,
    intro: "Cargar sólo números verificados. La plataforma no trae ninguno.",
    campos: [
      { k: "nombre", l: "Zona de operación", req: 1 },
      { k: "emergencias", l: "Emergencias", t: "tel" },
      { k: "bomberos", l: "Bomberos", t: "tel" },
      { k: "oficina", l: "Oficina central", t: "tel" },
      { k: "jefe", l: "Jefe de área", t: "tel" },
      { k: "supervisor", l: "Supervisor de obra", t: "tel" },
      { k: "hospital", l: "Centro médico más cercano", ancho: 1 },
    ],
    quitar: N.vacio(i)
      ? null
      : [
          "Quitar zona",
          async () => {
            await guardar("config", { ...c, id: "general", zonas: c.zonas.filter((_, k) => k !== +i) });
          },
        ],
    async guardar(v) {
      const zs = [...c.zonas];
      if (N.vacio(i)) zs.push(v);
      else zs[i] = v;
      await guardar("config", { ...c, id: "general", zonas: zs });
    },
  };
};

F.pesos = () => ({
  titulo: "Peso de cada hito en el avance",
  intro: "Todos pesan 1 hasta que se definan otros valores.",
  valores: Object.fromEntries(T.HITOS.map(h => ["h" + h.n, cfg().pesos[h.n] ?? 1])),
  campos: T.HITOS.map(h => ({ k: "h" + h.n, l: `${h.n}. ${h.nombre}`, t: "num" })),
  async guardar(v) {
    const p = {};
    for (const h of T.HITOS) {
      const x = v["h" + h.n];
      if (x < 0) return "No se admiten pesos negativos.";
      p[h.n] = N.vacio(x) ? 1 : x;
    }
    await guardar("config", { ...cfg(), id: "general", pesos: p });
  },
});

F.beneficios = () => {
  const b = cfg().beneficios || {};
  return {
    titulo: "Beneficios por perfil",
    intro: "Uno por línea. Cada persona ve los suyos en la app móvil, en Mi cuenta.",
    valores: Object.fromEntries(Object.keys(T.ROLES).map(k => [k, (b[k] || []).join("\n")])),
    campos: Object.entries(T.ROLES)
      .filter(([k]) => k !== "CONSULTA")
      .map(([k, r]) => ({ k, l: r[0], t: "area" })),
    async guardar(v) {
      const o = {};
      for (const k in v) {
        const l = v[k]
          .split("\n")
          .map(s => s.trim())
          .filter(Boolean);
        if (l.length) o[k] = l;
      }
      await guardar("config", { ...cfg(), id: "general", beneficios: o });
    },
  };
};
