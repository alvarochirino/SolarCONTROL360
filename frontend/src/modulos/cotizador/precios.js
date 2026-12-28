/**
 * Cotizador · precios y márgenes.
 */
import { exige } from "../../base/permisos.js";
import { F } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";
import { K, PD, aNum } from "./estado.js";

const PT = [
  ["est", "Estructura", "por panel"],
  ["dc", "Tablero DC", "por string"],
  ["ac", "Tablero AC", "por amperio del interruptor"],
  ["cab", "Conductores y canalizaciones", "por panel"],
  ["pt", "Puesta a tierra", ""],
  ["var", "Señalización y consumibles", ""],
  ["inst", "Instalación", "por panel"],
  ["ing", "Ingeniería y trámite", ""],
  ["tra", "Transporte", "por panel"],
];

F.comercial = () => {
  if (!exige("precios")) return;
  const k = K() || {
      com: 0,
      mar: 0,
      imp: 5,
      tax: 16,
      alza: 7,
      deg: 0.5,
      pr: 77,
      cob: 90,
      tasas: 60,
      hsp: PD.TEC.hsp,
      panel: PD.TEC.panel,
      part: {},
      inversores: [],
      bat_kwh: 5.12,
      firma: 3500,
      cuotas: 3,
      validez: 15,
    },
    v = { ...k, hsp: k.hsp.map(x => String(x).replace(".", ",")).join("; ") };
  for (const [q] of PT) {
    v["f_" + q] = (k.part[q] || [])[0];
    v["v_" + q] = (k.part[q] || [])[1];
  }
  for (const q in k.panel) v["p_" + q] = k.panel[q];
  const n = (q, l, u, x = {}) => ({ k: q, l, u, t: "num", req: 1, ...x });
  return {
    titulo: "Precios y márgenes",
    valores: v,
    campos: [
      n("tc", "Tipo de cambio", "Bs/USD", { ayuda: "Verifique el vigente antes de cotizar" }),
      n("com", "Comisión sobre productos", "%"),
      n("mar", "Margen sobre servicios", "%"),
      n("imp", "Imprevistos", "%"),
      n("tax", "Impuestos si se factura", "%"),
      { t: "titulo", l: "Panel de referencia" },
      { k: "p_m", l: "Marca y modelo", req: 1 },
      n("p_w", "Potencia", "W"),
      n("usd_panel", "Costo", "USD"),
      n("p_largo", "Largo", "m"),
      n("p_ancho", "Ancho", "m"),
      n("p_voc", "Voc", "V"),
      n("p_isc", "Isc", "A"),
      n("p_vmp", "Vmp", "V"),
      n("p_imp", "Imp", "A"),
      n("p_kg", "Peso", "kg"),
      { t: "titulo", l: "Otros equipos" },
      n("usd_kw", "Inversor sin precio en la lista", "USD/kW"),
      n("bat_kwh", "Capacidad de cada batería", "kWh"),
      n("usd_bat", "Costo de cada batería", "USD"),
      { t: "titulo", l: "Partidas en USD: parte fija y parte variable" },
      {
        t: "nota",
        l: "Se usan mientras falten precios en el catálogo. Cuando todos los materiales de una partida tienen precio, manda el catálogo.",
      },
      ...PT.flatMap(([q, l, u]) => [n("f_" + q, l + ", fijo", "USD"), n("v_" + q, u ? `${l}, ${u}` : l + ", variable", "USD")]),
      { t: "titulo", l: "Energía" },
      n("alza", "Alza anual de la tarifa", "%", { ayuda: "Supuesto, no es una proyección oficial" }),
      n("deg", "Pérdida anual de los paneles", "%"),
      n("pr", "Rendimiento global", "%"),
      n("cob", "Consumo que se cubre", "%"),
      n("tasas", "Aseo y alumbrado", "Bs/mes"),
      {
        k: "hsp",
        l: "Recurso solar de enero a diciembre, kWh/m² al día",
        req: 1,
        ancho: 1,
        ayuda: "Doce valores separados por punto y coma",
      },
      { k: "hsp_fuente", l: "Fuente del recurso solar", ancho: 1 },
      { k: "hsp_ok", l: "Es una serie medida o satelital para la zona (PVGIS, NASA POWER)", t: "chk" },
      { t: "titulo", l: "Condiciones de la cotización" },
      n("firma", "Pago a la firma", "Bs"),
      n("cuotas", "Cuotas del saldo", "u"),
      n("validez", "Validez", "días"),
      { k: "fuente", l: "De dónde salen los precios", t: "area" },
    ],
    async guardar(w) {
      const h = w.hsp.split(";").map(x => aNum(x));
      if (h.length !== 12 || h.some(x => !(x > 1 && x < 9))) return "El recurso solar necesita doce valores entre 1 y 9.";
      if (!(w.tc > 0)) return "El tipo de cambio debe ser mayor que cero.";
      if (w.tax >= 100 || [w.com, w.mar, w.imp, w.tax].some(x => x < 0)) return "Revise los porcentajes.";
      if (!(w.p_w > 0 && w.p_largo > 0 && w.p_ancho > 0 && w.p_voc > 0 && w.p_vmp > 0 && w.p_isc > 0))
        return "Revise los datos del panel.";
      if (!(w.bat_kwh > 0) || w.cuotas < 1) return "Revise la batería y las cuotas.";
      const o = { ...k, id: "comercial", part: {}, panel: { ...k.panel } };
      for (const q in w) {
        if (/^[fv]_/.test(q)) continue;
        if (q.startsWith("p_")) o.panel[q.slice(2)] = w[q];
        else o[q] = w[q];
      }
      o.hsp = h;
      for (const [q] of PT) o.part[q] = [w["f_" + q], w["v_" + q]];
      await guardar("config", o);
    },
  };
};

F.invcom = j => {
  if (!exige("precios")) return;
  const k = K(),
    i = j === "nuevo" ? { f: 1, tipo: "On-grid" } : k.inversores[+j];
  return {
    titulo: j === "nuevo" ? "Agregar inversor" : i.m,
    valores: { ...i, f: String(i.f) },
    intro: "<p>Los límites eléctricos vacíos se toman de un equipo típico. Con la ficha, el diseño es más preciso.</p>",
    ...(j === "nuevo"
      ? {}
      : {
          quitar: [
            "Quitar de la lista",
            async () => {
              await guardar("config", { ...K(), inversores: K().inversores.filter((_, q) => q !== +j) });
            },
          ],
        }),
    campos: [
      { k: "m", l: "Marca y modelo", req: 1, ancho: 1 },
      { k: "kw", l: "Potencia AC", u: "kW", t: "num", req: 1 },
      {
        k: "f",
        l: "Suministro",
        t: "sel",
        req: 1,
        op: [
          ["1", "Monofásico"],
          ["3", "Trifásico"],
        ],
      },
      { k: "tipo", l: "Tipo", t: "sel", req: 1, op: ["On-grid", "Híbrido"] },
      { k: "usd", l: "Costo", u: "USD", t: "num", req: 1 },
      { k: "ref", l: "Es un precio de referencia, falta cotizarlo", t: "chk" },
      { t: "titulo", l: "Límites de la ficha técnica" },
      { k: "vdc", l: "Tensión DC máxima", u: "V", t: "num" },
      { k: "vmin", l: "MPPT mínimo", u: "V", t: "num" },
      { k: "vmax", l: "MPPT máximo", u: "V", t: "num" },
      { k: "mppt", l: "Cantidad de MPPT", t: "num" },
      { k: "spm", l: "Strings por MPPT", t: "num" },
      { k: "imax", l: "Corriente máxima por MPPT", u: "A", t: "num" },
      { k: "isc", l: "Cortocircuito máximo por MPPT", u: "A", t: "num" },
    ],
    async guardar(v) {
      if (!(v.kw > 0) || !(v.usd > 0)) return "La potencia y el costo deben ser mayores que cero.";
      const o = {};
      for (const q in v) if (v[q] !== null && v[q] !== "" && v[q] !== false) o[q] = q === "f" ? +v[q] : v[q];
      const l = [...K().inversores];
      j === "nuevo" ? l.push(o) : (l[+j] = o);
      await guardar("config", { ...K(), inversores: l });
    },
  };
};
