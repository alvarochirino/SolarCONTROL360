/**
 * Excel de 16 hojas de la obra.
 */
import { O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G } from "../../base/estado.js";
import { f10 } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { A } from "../../base/registro.js";
import { bajar, lib } from "./librerias.js";

/* ---------- Excel ---------- */
export const AZ = "FF12304F";

const VE = "FF2E8B57";

export async function libro(pid) {
  const ExcelJS = await lib("exceljs");
  const x = O.ctx(pid),
    p = x.p,
    ls = O.lineas(pid),
    pr = O.presup(pid, ls),
    c = O.comp(pid),
    f = O.fuentesDe(pid),
    g = O.cfg(),
    W = new ExcelJS.Workbook();
  W.creator = "SOLARCONTROL 360";
  W.created = new Date();
  const imp = c.impuesto ?? g.impuesto,
    cont = c.contingencia ?? g.contingencia,
    din = "#,##0.00",
    ver = `v${c.version || 1} ${c.aprobado ? "aprobada " + f10(c.aprobado.fecha) : "borrador"}`;
  const hoja = (n, tit, cols) => {
    const h = W.addWorksheet(n, {
      views: [{ state: "frozen", ySplit: 5, showGridLines: false }],
      pageSetup: {
        paperSize: 9,
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        printTitlesRow: "5:5",
      },
    });
    h.columns = cols.map(k => ({ width: k[1] }));
    h.mergeCells(1, 1, 1, Math.min(cols.length, 8));
    Object.assign(h.getCell(1, 1), { value: tit, font: { bold: true, size: 15, color: { argb: AZ } } });
    h.getCell(2, 1).value = `${p.codigo} · ${p.cliente} · ${p.kwp || "—"} kWp ${p.tipo}`;
    h.getCell(3, 1).value = `Fecha ${f10(N.hoy())} · Responsable técnico: ${p.responsable || "sin asignar"} · Presupuesto ${ver}`;
    h.getCell(3, 1).font = { color: { argb: "FF5B6B7A" } };
    const r = h.getRow(5);
    cols.forEach((k, i) => {
      const q = r.getCell(i + 1);
      q.value = k[0];
      q.font = { bold: true, color: { argb: "FFFFFFFF" } };
      q.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AZ } };
      q.alignment = { vertical: "middle", wrapText: true };
    });
    r.height = 32;
    return h;
  };
  const borde = r =>
    r.eachCell({ includeEmpty: true }, q => {
      q.border = { bottom: { style: "hair", color: { argb: "FFC5CED6" } } };
      q.alignment = { vertical: "top", wrapText: true };
    });
  const total = r => {
    r.font = { bold: true };
    r.eachCell({ includeEmpty: true }, q => {
      q.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE3F1E8" } };
      q.border = { top: { style: "thin", color: { argb: VE } } };
    });
  };
  const R = hoja("Resumen", "Resumen ejecutivo", [
    ["Concepto", 38],
    ["Valor", 34],
    ["Unidad", 12],
    ["Origen del dato", 22],
  ]);
  const usadas = {},
    mat = [
      ["Código", 10],
      ["Descripción", 38],
      ["Especificación", 30],
      ["Unidad", 9],
      ["Marca", 14],
      ["Modelo", 16],
      ["Cantidad proyecto", 11],
      ["Cantidad verificada", 11],
      ["Cantidad requerida", 11],
      ["Disponible", 11],
      ["Faltante", 10],
      ["Precio unitario Bs", 13],
      ["Costo total Bs", 14],
      ["Proveedor", 18],
      ["Sustento", 44],
      ["Observaciones", 24],
    ];
  for (const [k, nom, corto] of O.categorias()) {
    const fijo = T.CATEGORIAS.some(q => q[0] === k);
    if (!fijo && !ls.some(l => l.cat === k && l.req > 0)) continue;
    const h = hoja(corto, nom, mat),
      fil = ls.filter(l => l.cat === k && (l.req > 0 || l.error));
    let i = 6;
    for (const l of fil) {
      const r = h.getRow(i);
      r.values = [
        l.cod,
        l.desc,
        l.spec,
        l.u,
        l.marca,
        l.modelo,
        l.qP,
        l.qI,
        l.req,
        l.disp,
        { formula: `MAX(0,I${i}-J${i})`, result: l.falta },
        l.precio,
        { formula: `I${i}*L${i}`, result: l.sub },
        l.proveedor,
        l.sustento || l.error,
        [l.obs, l.cambio ? `Incluye +${l.cambio} por orden de cambio` : ""].filter(Boolean).join(". "),
      ];
      borde(r);
      [12, 13].forEach(q => (r.getCell(q).numFmt = din));
      r.getCell(12).dataValidation = {
        type: "decimal",
        operator: "greaterThanOrEqual",
        formulae: [0],
        allowBlank: true,
        showErrorMessage: true,
        error: "El precio no puede ser negativo",
      };
      r.getCell(10).dataValidation = {
        type: "decimal",
        operator: "greaterThanOrEqual",
        formulae: [0],
        allowBlank: true,
        showErrorMessage: true,
        error: "Cantidad no válida",
      };
      i++;
    }
    if (i === 6) {
      h.getCell(6, 2).value = "Sin ítems requeridos";
      i++;
    }
    h.autoFilter = `A5:P${i - 1}`;
    const r = h.getRow(i);
    r.getCell(2).value = "Subtotal " + nom;
    r.getCell(13).value = { formula: `SUM(M6:M${i - 1})`, result: pr.porCat[k] ? pr.porCat[k].sub : 0 };
    r.getCell(13).numFmt = din;
    for (let q = 1; q <= 16; q++) r.getCell(q).value ??= null;
    total(r);
    usadas[k] = { h: corto, t: i };
  }
  const P = hoja("Presupuesto", "Presupuesto general", [
    ["Categoría", 40],
    ["Ítems", 10],
    ["Subtotal Bs", 18],
    ["Participación", 14],
  ]);
  let i = 6;
  const ini = 6,
    claves = Object.keys(usadas);
  for (const k of claves) {
    const q = pr.porCat[k] || { items: 0, sub: 0 },
      r = P.getRow(i);
    r.values = [
      O.categorias().find(z => z[0] === k)[1],
      { formula: `COUNTIF('${usadas[k].h}'!I6:I${usadas[k].t - 1},">0")`, result: q.items },
      { formula: `'${usadas[k].h}'!M${usadas[k].t}`, result: q.sub },
      { formula: `IF($C$${ini + claves.length}=0,0,C${i}/$C$${ini + claves.length})`, result: pr.sub ? q.sub / pr.sub : 0 },
    ];
    borde(r);
    r.getCell(3).numFmt = din;
    r.getCell(4).numFmt = "0.0%";
    i++;
  }
  const s = i,
    put = (a, b, fml, res, neg) => {
      const r = P.getRow(i++);
      r.getCell(1).value = a;
      r.getCell(2).value = b;
      r.getCell(3).value = { formula: fml, result: res };
      r.getCell(3).numFmt = din;
      if (typeof b === "number") r.getCell(2).numFmt = "0.0%";
      neg ? total(r) : borde(r);
    };
  put("Subtotal", null, `SUM(C${ini}:C${s - 1})`, pr.sub, 1);
  put("Impuestos", imp / 100, `C${s}*B${s + 1}`, pr.imp);
  put("Total general", null, `C${s}+C${s + 1}`, pr.total, 1);
  put("Contingencia", cont / 100, `C${s + 2}*B${s + 3}`, pr.cont);
  put("Presupuesto final", null, `C${s + 2}+C${s + 3}`, pr.final, 1);
  if (pr.sinPrecio) {
    P.getCell(i + 1, 1).value = `Atención: ${pr.sinPrecio} ítem(s) requeridos sin precio. El total está incompleto.`;
    P.getCell(i + 1, 1).font = { bold: true, color: { argb: "FFC62828" } };
  }
  const K = hoja("Comparativo", "Comparativo proyecto e inspección", [
    ["Dato o material", 42],
    ["Unidad", 10],
    ["Proyecto", 13],
    ["Inspección", 13],
    ["Diseño definitivo", 13],
    ["Diferencia", 12],
    ["Variación", 12],
  ]);
  i = 6;
  const fila = (a, u, p1, i1, d1) => {
    const r = K.getRow(i);
    r.values = [
      a,
      u,
      p1,
      i1,
      d1,
      { formula: `D${i}-C${i}`, result: N.r2((i1 || 0) - (p1 || 0)) },
      { formula: `IF(C${i}=0,"",(D${i}-C${i})/C${i})`, result: p1 ? (i1 - p1) / p1 : "" },
    ];
    borde(r);
    r.getCell(7).numFmt = "+0.0%;-0.0%;0%";
    if (p1 !== i1) r.getCell(6).font = { bold: true, color: { argb: AZ } };
    i++;
  };
  for (const [k, n, u] of [...T.VARS, ...T.DERIV.map(d => [d[0], d[1], ""])])
    if (f.P[k] !== null || f.I[k] !== null) fila(n, u, f.P[k], f.I[k], f.D[k]);
  for (const l of ls)
    if (l.formula && l.qP !== null && l.qI !== null && l.qP !== l.qI) fila(`${l.cod} ${l.desc}`, l.u, l.qP, l.qI, l.base);
  K.autoFilter = `A5:G${i - 1}`;
  const V = hoja("Inventario", "Inventario disponible", [
      ["Código", 10],
      ["Descripción", 44],
      ["Unidad", 10],
      ["Libre en almacén", 14],
      ["Asignado al proyecto", 14],
      ["Disponible para el proyecto", 16],
    ]),
    lb = O.stock(),
    tt = O.stock(pid);
  i = 6;
  for (const m of O.catalogo())
    if (tt[m.cod] || lb[m.cod]) {
      const r = V.getRow(i);
      r.values = [
        m.cod,
        m.desc,
        m.u,
        lb[m.cod] || 0,
        N.r2((tt[m.cod] || 0) - (lb[m.cod] || 0)),
        { formula: `D${i}+E${i}`, result: tt[m.cod] || 0 },
      ];
      borde(r);
      i++;
    }
  if (i === 6) V.getCell(6, 1).value = "Sin existencias registradas.";
  else V.autoFilter = `A5:F${i - 1}`;
  const Q = hoja("Compras", "Requerimiento de compras", [
      ["Código", 10],
      ["Descripción", 40],
      ["Especificación", 32],
      ["Unidad", 9],
      ["Faltante", 11],
      ["Ya solicitado", 12],
      ["Por solicitar", 12],
      ["Precio unitario Bs", 14],
      ["Costo estimado Bs", 15],
      ["Proveedor", 20],
    ]),
    ya = O.pedido(pid);
  i = 6;
  for (const l of ls)
    if (l.falta > 0 && l.cat !== "MO") {
      const y = ya[l.cod] || 0,
        r = Q.getRow(i);
      r.values = [
        l.cod,
        l.desc,
        l.spec,
        l.u,
        l.falta,
        y,
        { formula: `MAX(0,E${i}-F${i})`, result: Math.max(0, N.r2(l.falta - y)) },
        l.precio,
        { formula: `G${i}*H${i}`, result: N.r2(Math.max(0, l.falta - y) * (l.precio || 0)) },
        l.proveedor,
      ];
      borde(r);
      [8, 9].forEach(q => (r.getCell(q).numFmt = din));
      i++;
    }
  if (i > 6) {
    Q.autoFilter = `A5:J${i - 1}`;
    const r = Q.getRow(i);
    r.getCell(2).value = "Total estimado";
    r.getCell(9).value = {
      formula: `SUM(I6:I${i - 1})`,
      result: N.r2(
        ls
          .filter(l => l.falta > 0 && l.cat !== "MO")
          .reduce((a, l) => a + Math.max(0, l.falta - (ya[l.cod] || 0)) * (l.precio || 0), 0)
      ),
    };
    r.getCell(9).numFmt = din;
    for (let q = 1; q <= 10; q++) r.getCell(q).value ??= null;
    total(r);
  }
  i = 6;
  const fin = (a, b, u, o) => {
    const r = R.getRow(i++);
    r.values = [a, b, u || "", o || ""];
    borde(r);
    r.getCell(2).alignment = { horizontal: "left" };
    if (b && b.formula) r.getCell(2).numFmt = din;
  };
  fin("Código del proyecto", p.codigo);
  fin("Cliente", p.cliente);
  fin("Dirección", p.direccion);
  fin("Tipo de instalación", p.tipo);
  for (const k of ["n_pan", "pan_w", "n_inv", "kw_inv", "n_str", "d_dc", "d_ac", "sep_apoyo"]) {
    const v = T.VARS.find(z => z[0] === k);
    fin(v[1], f.D[k], v[2], f.origen[k]);
  }
  fin("Potencia del generador", f.D.kwp, "kWp", "Calculado");
  fin("Dictamen del techo", (T.TECHO.dictamen.find(d => d[0] === ((x.insp || {}).techo || {}).dictamen) || ["", "Pendiente"])[1]);
  fin("Diseño definitivo", c.diseno ? `Aprobado por ${c.diseno.nombre} (${c.diseno.registro})` : "Sin aprobar");
  fin("Diferencias entre proyecto e inspección", f.dif.length, "datos");
  fin("Subtotal", { formula: `Presupuesto!C${s}`, result: pr.sub }, "Bs");
  fin("Impuestos", { formula: `Presupuesto!C${s + 1}`, result: pr.imp }, "Bs");
  fin("Contingencia", { formula: `Presupuesto!C${s + 3}`, result: pr.cont }, "Bs");
  fin("Presupuesto final", { formula: `Presupuesto!C${s + 4}`, result: pr.final }, "Bs");
  total(R.getRow(i - 1));
  fin("Materiales sin precio", pr.sinPrecio, "ítems");
  if (p.demo) fin("Aviso", "Proyecto de demostración: precios y mediciones ficticios");
  return W.xlsx.writeBuffer();
}

A.excel = async pid => {
  aviso("Generando Excel…");
  const b = await libro(pid),
    p = G("proyectos", pid);
  await bajar(
    `${p.codigo} Matriz de materiales v${O.comp(pid).version || 1}.xlsx`,
    new Blob([b], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
  );
};
