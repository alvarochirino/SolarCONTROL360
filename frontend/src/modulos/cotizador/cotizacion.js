/**
 * Cotizador · emisión, PDF, Excel y creación de la obra.
 */
import { DOCS, O } from "../../enlaces.js";
import { G, L, S } from "../../base/estado.js";
import { bs, f10, nid, num } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { exige, puede } from "../../base/permisos.js";
import { A, F } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";
import { PD, bs0, calc, entrada, hoy, minus, n0, r2 } from "./estado.js";
import { congelar, fijarUltimo, resumen, ultimo } from "./estimaciones.js";
import { avisos, limpia, sinMar } from "./resultado.js";

/* ---------- cotización ---------- */
const numero = () => {
  const a = new Date().getFullYear(),
    n = L("estimaciones")
      .map(x => (String(x.numero || "").match(new RegExp(`^COT-${a}-(\\d+)`)) || [])[1])
      .filter(Boolean)
      .map(Number);
  return `COT-${a}-${String(Math.max(0, ...n) + 1).padStart(3, "0")}`;
};

F.cotizacion = () => {
  if (!exige("cotizar")) return;
  const r = calc();
  if (r.falta) {
    aviso(r.falta, 1);
    return;
  }
  if (!r.p) {
    aviso("Faltan los precios y márgenes.", 1);
    return;
  }
  const x = ultimo && G("estimaciones", ultimo),
    y = x && x.estado !== "PROYECTO" ? x : null;
  return {
    titulo: "Emitir cotización",
    boton: "Emitir y descargar PDF",
    hecho: "Cotización emitida",
    valores: {
      municipio: "Santa Cruz de la Sierra",
      precio: r.p.sf_bs,
      ...(y || {}),
      ...(y && y.precio ? { precio: r.p.sf_bs } : {}),
      mats: true,
    },
    intro: `<p>${r.d.n} paneles, ${n0(r.d.kwp, 2)} kWp, inversor de ${n0(r.d.kw, 1)} kW. Precisión ${r.nivel.toLowerCase()}, precio ±${r.p.band} %.</p>${avisos(r)}`,
    campos: [
      { k: "cliente", l: "Nombre del cliente", req: 1 },
      { k: "telefono", l: "Teléfono", t: "tel" },
      { k: "direccion", l: "Dirección", req: 1, ancho: 1 },
      { k: "municipio", l: "Municipio" },
      { k: "gps", l: "Ubicación GPS" },
      { k: "precio", l: "Precio sin factura", u: "Bs", t: "num", req: 1, ayuda: `Calculado: ${bs0(r.p.sf_bs)}` },
      { k: "motivo", l: "Motivo si cambia el precio" },
      { k: "mats", l: "Incluir la lista completa de materiales", t: "chk" },
      { k: "nota", l: "Nota para el cliente", t: "area" },
    ],
    async guardar(v) {
      if (v.gps && !O.coord(v.gps)) return "No se reconoce la ubicación.";
      if (!(v.precio > 0)) return "El precio debe ser mayor que cero.";
      const dif = Math.abs(v.precio - r.p.sf_bs) > 0.5;
      if (dif && !v.motivo) return "Explique por qué cambia el precio calculado.";
      const costo = (r.p.cd + r.p.im) * r.K.tc;
      if (v.precio < costo && !puede("aprobar_computo") && !S.owner)
        return "Ese precio no cubre el costo. Debe autorizarlo la dirección.";
      const f = congelar(r),
        id = y ? y.id : nid("EST");
      f.p.sf_bs = v.precio;
      f.p.cf_bs = r2(v.precio / (1 - r.K.tax / 100));
      if (dif && r.g.ahorro) {
        f.ret = PD.retorno(v.precio, r.g.ahorro, r.K);
        f.ret_cf = PD.retorno(f.p.cf_bs, r.g.ahorro, r.K);
      }
      const nu = y && y.numero ? y.numero : numero(),
        ver = y && y.numero ? (y.ver || 1) + 1 : 1;
      await guardar(
        "estimaciones",
        {
          ...(y || {}),
          ...v,
          id,
          fecha: hoy(),
          entrada: entrada(),
          r: { ...resumen(r), sf: v.precio, cf: f.p.cf_bs, ret: f.ret ? r2(f.ret) : null },
          foto: f,
          numero: nu,
          ver,
          estado: "COTIZADA",
        },
        dif ? v.motivo : ver > 1 ? "Nueva versión" : ""
      );
      fijarUltimo(id);
      if (v.precio < costo) setTimeout(() => aviso("Atención: ese precio queda por debajo del costo calculado.", 1), 3500);
      await A.cotpdf(id);
    },
  };
};

A.cotpdf = async id => {
  const x = G("estimaciones", id),
    f = x.foto,
    d = f.d,
    g = f.g,
    k = f.K,
    cu = Math.max(1, k.cuotas),
    fi = Math.min(k.firma, f.p.sf_bs),
    n = x.numero + (x.ver > 1 ? ` v${x.ver}` : "");
  aviso("Generando la cotización…");
  const plan = t => {
    const s = r2(t - fi),
      c = Math.floor((s / cu) * 100) / 100;
    return [
      ["A la firma", bs(fi)],
      ...Array.from({ length: cu }, (_, i) => [`Cuota ${i + 1} de ${cu}`, bs(i === cu - 1 ? r2(s - c * (cu - 1)) : c)]),
    ];
  };
  const sup = [
    `Los datos salen de ${{ factura: "la factura de luz", techo: "el techo disponible", paneles: "la cantidad de paneles", inversor: "el inversor elegido", inversion: "el monto de inversión" }[x.entrada.base]}.`,
    `Rendimiento global de ${num(k.pr)} % y radiación de referencia; la generación real puede variar ±${f.bg} %.`,
    g.ahorro
      ? `El ahorro supone que la distribuidora reconoce los excedentes como crédito y no incluye aseo ni alumbrado. El retorno supone un alza de tarifa de ${num(k.alza)} % al año, que no es una proyección oficial.`
      : "",
    f.mej.length ? `Por confirmar: ${minus(f.mej)}.` : "",
    ...f.av.filter(a => !/calibró|lista:/.test(a)),
  ]
    .filter(Boolean)
    .join(" ");
  const cats = O.categorias(),
    ls = f.ls.filter(sinMar),
    prin = ls.filter(l => l.cat === "EQ");
  const s = [
    {
      t: "Cliente",
      kv: [
        ["Nombre", x.cliente],
        ["Dirección", [x.direccion, x.municipio].filter(Boolean).join(", ") || "-"],
        ...(x.telefono ? [["Teléfono", x.telefono]] : []),
        ["Fecha y validez", `${f10(x.fecha)}, válida por ${k.validez} días`],
      ],
    },
    {
      t: "Sistema propuesto",
      kv: [
        ["Potencia", `${num(d.kwp)} kWp en paneles, ${num(d.kw)} kW en inversor`],
        ["Paneles", `${d.n} de ${k.panel.w} W, ${k.panel.m}`],
        ["Inversor", `${d.q > 1 ? d.q + " x " : ""}${d.inv.m}, ${d.fases === 3 ? "trifásico" : "monofásico"}`],
        ...(d.bat ? [["Baterías", `${d.bat} unidades`]] : []),
        ["Superficie de techo", `${num(d.m2t, 0)} m² aproximados, ${num(d.kg, 0)} kg`],
        ["Categoría", f.categoria],
      ],
    },
    {
      t: "Energía y ahorro",
      kv: [
        ["Generación estimada", `${num(g.anual, 0)} kWh al año, ${num(g.anual / 12, 0)} kWh al mes`],
        ...(g.ahorro
          ? [
              ["Consumo considerado", `${num(f.c.anual, 0)} kWh al año`],
              ["Cobertura", `${num(g.cob * 100, 0)} %`],
              ["Ahorro estimado", `${bs0(g.ahorro)} el primer año, ${bs0(g.ahorro / 12)} al mes`],
              ["Recuperación", `${num(f.ret, 1)} años sin factura, ${num(f.ret_cf, 1)} años con factura`],
            ]
          : []),
      ],
    },
    {
      t: "Precio",
      kv: [
        ["Sin factura", bs(f.p.sf_bs)],
        ["Con factura (IVA e IT)", bs(f.p.cf_bs)],
        ["Variación posible", `±${f.p.band} % según la inspección y los precios del proveedor`],
      ],
    },
    { t: "Forma de pago, sin factura", head: ["Pago", "Monto"], body: plan(f.p.sf_bs), cs: { 1: { halign: "right" } } },
    ...(x.nota ? [{ t: "Nota", txt: x.nota }] : []),
    {
      t: x.mats === false ? "Equipos principales" : "Equipos y materiales",
      head: ["Material", "Especificación", "Cantidad"],
      body: (x.mats === false ? prin : cats.flatMap(c => ls.filter(l => l.cat === c[0]))).map(l => [
        l.desc,
        limpia(l.spec),
        `${num(l.req)} ${l.u}`,
      ]),
      cs: { 2: { halign: "right" } },
    },
    ...(g.ahorro
      ? [
          {
            t: "Detalle mensual de energía",
            head: ["Mes", "Genera kWh", "Consume kWh", "Factura hoy Bs", "Con el sistema Bs"],
            body: PD.MESES.map((m, i) => [m, num(g.gen[i], 0), num(f.c.mes[i], 0), num(g.antes[i], 0), num(g.desp[i], 0)]),
            cs: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" } },
          },
        ]
      : []),
    {
      t: "Incluye",
      txt: "Equipos y materiales detallados, estructura, protecciones, puesta a tierra, transporte, instalación, ingeniería, trámite ante la distribuidora, pruebas y puesta en marcha.",
    },
    { t: "No incluye", txt: "Refuerzo del techo, obras civiles, cambio de acometida ni medidor que cobre la distribuidora." },
    {
      t: "Alcance de este cálculo",
      txt:
        sup +
        " Es un predimensionamiento: el diseño definitivo requiere la inspección del techo, las fichas de los equipos y la firma de un ingeniero habilitado. No garantiza la aprobación de la distribuidora ni el ahorro.",
    },
  ];
  await DOCS.bajar(
    `${n} ${x.cliente.replace(/[^\p{L}\d ._-]/gu, "")}.pdf`,
    await DOCS.docPdf("Cotización preliminar", null, s, { num: n, pie: `${n}. Precio preliminar, sujeto a inspección.` })
  );
};

A.cotobra = async id => {
  if (!exige("proyectos")) return;
  const x = G("estimaciones", id);
  if (x.estado !== "COTIZADA") return aviso("Primero emita la cotización.", 1);
  const f = x.foto,
    d = f.d,
    g = O.coord(x.gps || ""),
    a = new Date().getFullYear(),
    n = L("proyectos")
      .map(p => (String(p.codigo).match(new RegExp(`^SC-${a}-(\\d+)`)) || [])[1])
      .filter(Boolean)
      .map(Number),
    pid = "P" + Date.now().toString(36);
  await guardar("proyectos", {
    id: pid,
    codigo: `SC-${a}-${String(Math.max(0, ...n) + 1).padStart(3, "0")}`,
    cliente: x.cliente,
    telefono: x.telefono || "",
    direccion: x.direccion || "",
    municipio: x.municipio || "",
    lat: g ? g[0] : null,
    lon: g ? g[1] : null,
    tipo: d.bat ? "Híbrida" : "On-grid",
    kwp: d.kwp,
    inversor: d.inv.m,
    panel: f.K.panel.m,
    bateria_kwh: d.bat ? r2(d.vars.n_bat * d.vars.kwh_bat) : null,
    tension: `${d.vars.v_red} V`,
    pro: d.vars,
    cotizacion: x.numero,
  });
  await guardar("estimaciones", { ...x, estado: "PROYECTO", proyectoId: pid });
  aviso("Obra creada con los datos de la cotización. Falta la inspección.");
  location.hash = "p-" + pid + "-resumen";
};

A.estxls = async () => {
  if (!puede("precios") && !puede("computo")) return;
  const r = calc();
  if (r.falta || !r.p) return;
  const ExcelJS = await DOCS.lib("exceljs");
  const W = new ExcelJS.Workbook(),
    k = r.K,
    cab = (w, c) => {
      w.columns = c.map(([h, a]) => ({ header: h, width: a }));
      w.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
      w.getRow(1).eachCell(q => (q.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF12304F" } }));
      w.views = [{ state: "frozen", ySplit: 1 }];
    },
    az = c => {
      c.font = { color: { argb: "FF0000FF" } };
    };
  const P = W.addWorksheet("Parametros"),
    C = W.addWorksheet("Costos"),
    M = W.addWorksheet("Materiales"),
    E = W.addWorksheet("Energia");
  cab(P, [
    ["Parámetro", 38],
    ["Valor", 14],
  ]);
  [
    ["Tipo de cambio Bs/USD", k.tc],
    ["Comisión sobre productos", k.com / 100],
    ["Margen sobre servicios", k.mar / 100],
    ["Imprevistos", k.imp / 100],
    ["Impuestos si se factura", k.tax / 100],
    ["Potencia Wp", r.d.kwp * 1000],
    ["Ahorro del primer año Bs", r.g.ahorro || 0],
    ["Alza anual de tarifa", k.alza / 100],
    ["Pérdida anual de paneles", k.deg / 100],
  ].forEach((q, i) => {
    const c = P.addRow(q).getCell(2);
    az(c);
    c.numFmt = [1, 2, 3, 4, 7].includes(i) ? "0%" : i === 8 ? "0.0%" : "#,##0.00";
  });
  cab(C, [
    ["Partida", 46],
    ["Tipo", 12],
    ["Costo USD", 14],
    ["Recargo", 11],
    ["Precio USD", 14],
    ["Origen", 26],
    ["Error", 9],
  ]);
  const a = 2;
  for (const q of r.p.part) {
    const w = C.addRow([q.n, q.tipo, q.usd, null, null, q.src, q.err / 100]),
      i = w.number;
    az(w.getCell(3));
    const rc = (q.tipo === "producto" ? k.com : k.mar) / 100;
    w.getCell(4).value = { formula: `IF(B${i}="producto",Parametros!$B$3,Parametros!$B$4)`, result: rc };
    w.getCell(5).value = { formula: `C${i}*(1+D${i})`, result: r2(q.usd * (1 + rc)) };
  }
  const z = C.rowCount,
    F1 = (t, f, v, fm = "#,##0.00") => {
      const w = C.addRow([t]);
      w.getCell(5).value = { formula: f, result: v };
      w.getCell(5).numFmt = fm;
      w.font = { bold: true };
      return w.number;
    };
  C.addRow([]);
  const p = r.p,
    cd = F1("Costo directo USD", `SUM(C${a}:C${z})`, p.cd),
    im = F1("Imprevistos con recargo USD", `E${cd}*Parametros!$B$5*SUM(E${a}:E${z})/E${cd}`, r2(p.im + p.rim)),
    sf = F1("Precio sin factura USD", `SUM(E${a}:E${z})+E${im}`, p.sf),
    sb = F1("Precio sin factura Bs, a centenas", `ROUND(E${sf}*Parametros!$B$2,-2)`, p.sf_bs);
  F1("Precio con factura Bs", `E${sb}/(1-Parametros!$B$6)`, p.cf_bs);
  F1("Precio USD por Wp", `E${sf}/Parametros!$B$7`, p.usd_wp, "0.00");
  if (r.ret)
    F1(
      "Recuperación sin factura, años",
      `LN(1+E${sb}*((1+Parametros!$B$9)*(1-Parametros!$B$10)-1)/Parametros!$B$8)/LN((1+Parametros!$B$9)*(1-Parametros!$B$10))`,
      r2(r.ret),
      "0.0"
    );
  [3, 5].forEach(c => (C.getColumn(c).numFmt = "#,##0.00"));
  [4, 7].forEach(c => (C.getColumn(c).numFmt = "0%"));
  C.getRow(C.rowCount).getCell(5).numFmt = r.ret ? "0.0" : "0.00";
  cab(M, [
    ["Código", 10],
    ["Material", 40],
    ["Especificación", 48],
    ["Unidad", 10],
    ["Cantidad", 11],
    ["Proveedor", 18],
    ["Precio Bs", 12],
    ["Importe Bs", 13],
  ]);
  r.ls.filter(sinMar).forEach(l => {
    const w = M.addRow([l.cod, l.desc, l.spec, l.u, l.req, l.proveedor, l.precio]),
      i = w.number;
    if (l.precio) w.getCell(8).value = { formula: `E${i}*G${i}`, result: l.sub };
  });
  [7, 8].forEach(c => (M.getColumn(c).numFmt = "#,##0.00"));
  cab(E, [
    ["Mes", 10],
    ["Generación kWh", 16],
    ["Consumo kWh", 14],
    ["Factura hoy Bs", 16],
    ["Con el sistema Bs", 17],
  ]);
  PD.MESES.forEach((m, i) =>
    E.addRow([
      m,
      r2(r.g.gen[i]),
      r.c ? r2(r.c.mes[i]) : null,
      r.g.antes ? r2(r.g.antes[i]) : null,
      r.g.desp ? r2(r.g.desp[i]) : null,
    ])
  );
  const t = E.addRow(["Total"]);
  t.font = { bold: true };
  ["B", "C", "D", "E"].forEach((c, i) => {
    const v = [r.g.gen, r.c && r.c.mes, r.g.antes, r.g.desp][i];
    if (v) t.getCell(i + 2).value = { formula: `SUM(${c}2:${c}13)`, result: r2(v.reduce((q, y) => q + y, 0)) };
  });
  [2, 3, 4, 5].forEach(c => (E.getColumn(c).numFmt = "#,##0"));
  await DOCS.bajar(`Predimensionamiento ${r.d.n} paneles ${hoy()}.xlsx`, new Blob([await W.xlsx.writeBuffer()]));
};
