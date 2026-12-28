/**
 * Listados en Excel y respaldo JSON.
 */
import { B, O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De, L } from "../../base/estado.js";
import { num } from "../../base/formato.js";
import { A } from "../../base/registro.js";
import { AZ } from "./excelObra.js";
import { bajar, lib } from "./librerias.js";

/* ---------- reportes generales, respaldo e importación desde ASMS ---------- */
A.xlsobras = async () => {
  const ExcelJS = await lib("exceljs");
  const W = new ExcelJS.Workbook(),
    h = W.addWorksheet("Obras", { views: [{ state: "frozen", ySplit: 1 }] });
  h.columns = [
    ["Código", 16],
    ["Cliente", 28],
    ["Municipio", 22],
    ["Tipo", 12],
    ["kWp", 9],
    ["Estado", 28],
    ["Avance", 10],
    ["Inicio", 12],
    ["Fin estimado", 12],
    ["Atrasada", 10],
    ["Presupuesto aprobado Bs", 16],
    ["Presupuesto actual Bs", 16],
    ["Recibido Bs", 16],
    ["Imprevistos abiertos", 12],
    ["Incidentes abiertos", 12],
    ["Supervisor", 22],
  ].map(([a, w]) => ({ header: a, width: w }));
  for (const p of O.visibles()) {
    const x = O.ctx(p.id);
    h.addRow([
      p.codigo,
      p.cliente,
      p.municipio,
      p.tipo,
      p.kwp,
      T.ESTADOS[x.estado - 1],
      x.avance / 100,
      p.inicio,
      p.fin,
      O.atrasado(x) ? "Sí" : "No",
      ((x.comp || {}).aprobado || {}).total ?? null,
      O.presup(p.id).final,
      O.ejecutado(p.id),
      x.cambios.filter(c => !c.rechazado && c.paso < 8).length,
      De("incidentes", p.id).filter(i => i.estado !== "Resuelto").length,
      p.supervisor,
    ]);
  }
  h.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.getRow(1).eachCell(q => {
    q.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AZ } };
    q.alignment = { wrapText: true, vertical: "middle" };
  });
  h.getColumn(7).numFmt = "0%";
  [11, 12, 13].forEach(k => (h.getColumn(k).numFmt = "#,##0.00"));
  h.autoFilter = "A1:P1";
  await bajar(`Reporte de obras ${N.hoy()}.xlsx`, new Blob([await W.xlsx.writeBuffer()]));
};

A.xlsfaltantes = async () => {
  const ExcelJS = await lib("exceljs");
  const W = new ExcelJS.Workbook(),
    h = W.addWorksheet("Faltantes"),
    t = {};
  for (const p of O.visibles())
    if (O.comp(p.id).aprobado && !p.cerrado)
      for (const l of O.porPedir(p.id)) {
        const q = (t[l.cod] = t[l.cod] || { l, c: 0, p: [] });
        q.c = N.r2(q.c + l.pedir);
        q.p.push(`${p.codigo}: ${num(l.pedir)}`);
      }
  h.columns = [
    ["Código", 10],
    ["Material", 42],
    ["Unidad", 10],
    ["Por solicitar", 14],
    ["Proveedor", 20],
    ["Proyectos", 60],
  ].map(([a, w]) => ({ header: a, width: w }));
  Object.values(t)
    .sort((a, b) => (a.l.proveedor || "~").localeCompare(b.l.proveedor || "~"))
    .forEach(q => h.addRow([q.l.cod, q.l.desc, q.l.u, q.c, q.l.proveedor || "", q.p.join("; ")]));
  h.getRow(1).font = { bold: true };
  h.autoFilter = "A1:F1";
  await bajar(`Materiales faltantes ${N.hoy()}.xlsx`, new Blob([await W.xlsx.writeBuffer()]));
};

A.respaldo = async () => {
  const o = { sistema: "SOLARCONTROL 360", version: 1, fecha: new Date().toISOString(), colecciones: {} };
  B.COLS.forEach(c => (o.colecciones[c] = L(c)));
  await bajar(`SOLARCONTROL360 respaldo ${N.hoy()}.json`, JSON.stringify(o));
};
