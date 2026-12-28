/**
 * Gastos · PDF y Excel.
 */
import { DOCS } from "../../enlaces.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G } from "../../base/estado.js";
import { bs, f10, num } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { A } from "../../base/registro.js";
import { quien } from "../../base/usuarios.js";
import { EST, TIPO, adj, hoy, r2, suma, vivos } from "./comun.js";
import { direc } from "./transporte.js";

/* ---------- salidas ---------- */
A.pdfgasto = async id => {
  const g = G("gastos", id),
    p = G("proyectos", g.proyectoId),
    q = G("qrs", g.qrId),
    t = g.tipo === "TRANSPORTE",
    tit = t
      ? "Orden de transporte"
      : g.tipo === "USO"
        ? "Nota de material usado"
        : g.quien === "DIRECTO"
          ? "Solicitud de pago a proveedor"
          : "Solicitud de reposición de gasto";
  aviso("Generando PDF…");
  await bajarPdf(
    `${g.codigo} ${tit}.pdf`,
    tit,
    p,
    [
      {
        kv: [
          ["Estado", EST[g.estado][0]],
          ["Obra", `${p.cliente}, ${direc(p)}`],
          ["Fecha", f10(g.fecha)],
          ...(g.proveedor ? [[t ? "Transportista" : "Proveedor", g.proveedor]] : []),
          ...(g.doc ? [[g.tipoDoc || "Nota de entrega", g.doc]] : []),
          ["Registró", quien(g.creadoPor)],
        ],
      },
      ...(t
        ? [
            {
              t: "Ruta",
              kv: [
                ["Desde", g.origenT],
                ["Hasta", g.destinoT],
                ["Salida", `${f10(g.fecha)} ${g.hora || ""}`],
                ["Recorrido", `${g.viaje}${g.km ? `, ${num(g.km)} km` : ""}`],
                ["Vehículo", [g.vehiculo, g.placa].filter(Boolean).join(", ") || "-"],
                ["Teléfono", g.tel || "-"],
                ...(g.entrega
                  ? [
                      [
                        "Entrega",
                        `${f10(g.entrega.fecha)} ${g.entrega.hora}, recibió ${g.entrega.recibio}. ${g.entrega.estado}. ${g.entrega.detalle || ""}`,
                      ],
                      ["Recibo", g.entrega.doc],
                    ]
                  : []),
              ],
            },
          ]
        : []),
      {
        t: t ? "Carga" : "Materiales",
        head: ["Material", "Especificación", "Cantidad", ...(t || g.tipo === "USO" ? [] : ["P. unitario", "Importe Bs"])],
        body: g.items.map(i => [
          i.desc,
          i.spec || "-",
          `${num(i.cant)} ${i.u}`,
          ...(t || g.tipo === "USO"
            ? []
            : [N.vacio(i.precio) ? "-" : num(i.precio), N.vacio(i.precio) ? "-" : num(r2(i.precio * i.cant))]),
        ]),
      },
      ...(g.total
        ? [
            {
              t: "Pago",
              kv: [
                ["Total", bs(g.total)],
                ["Se paga a", q ? `${q.titular}${q.banco ? ", " + q.banco : ""}` : "-"],
                ["Pago", g.pago ? `${f10(g.pago.fecha)}, ${g.pago.metodo} ${g.pago.trans}` : "Pendiente"],
              ],
            },
          ]
        : []),
      {
        t: "Respaldo",
        fotos: [...adj(g.proyectoId, g.id), ...(g.pago ? adj(g.proyectoId, g.pago.id) : [])].filter(f => f.c === "fotos"),
      },
    ],
    g.codigo
  );
};

const bajarPdf = async (n, tit, p, s, c) =>
  DOCS.bajar(n, await DOCS.docPdf(tit, p, s, { num: c, pie: "Documento interno de respaldo. No reemplaza la factura." }));

A.xlsgastos = async pid => {
  if (typeof pid !== "string") pid = "";
  const ExcelJS = await DOCS.lib("exceljs");
  const W = new ExcelJS.Workbook(),
    l = vivos(pid || null).sort((a, b) => String(a.fecha || "").localeCompare(b.fecha || "")),
    h = W.addWorksheet("Gastos", { views: [{ state: "frozen", ySplit: 1 }] }),
    d = W.addWorksheet("Detalle", { views: [{ state: "frozen", ySplit: 1 }] }),
    f = s => (s ? new Date(s + "T00:00:00Z") : null),
    cab = (w, c) => {
      w.columns = c.map(([a, n]) => ({ header: a, width: n }));
      w.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
      w.getRow(1).eachCell(q => {
        q.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF12304F" } };
        q.alignment = { wrapText: true, vertical: "middle" };
      });
      w.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: c.length } };
    };
  cab(h, [
    ["Código", 20],
    ["Obra", 26],
    ["Tipo", 16],
    ["Fecha", 12],
    ["Proveedor", 26],
    ["Respaldo", 16],
    ["Número", 14],
    ["Total Bs", 13],
    ["Estado", 18],
    ["Se paga a", 24],
    ["Reposición", 12],
    ["Fecha de pago", 13],
    ["Medio", 14],
    ["Comprobante", 18],
    ["Desde", 28],
    ["Hasta", 28],
    ["km", 9],
    ["Bs por km", 10],
    ["Registró", 20],
  ]);
  for (const g of l) {
    const r = h.addRow([
      g.codigo,
      (G("proyectos", g.proyectoId) || {}).cliente,
      TIPO[g.tipo],
      f(g.fecha),
      g.proveedor || "",
      g.tipo === "TRANSPORTE" ? "Recibo" : g.tipoDoc || "Nota de entrega",
      g.doc || (g.entrega || {}).doc || "",
      g.total || 0,
      EST[g.estado][0],
      (G("qrs", g.qrId) || {}).titular || "",
      g.quien === "REPOSICION" ? "Sí" : g.quien ? "No" : "",
      f((g.pago || {}).fecha),
      (g.pago || {}).metodo || "",
      (g.pago || {}).trans || "",
      g.origenT || "",
      g.destinoT || "",
      g.km || null,
      null,
      quien(g.creadoPor),
    ]);
    if (g.km) r.getCell(18).value = { formula: `H${r.number}/Q${r.number}`, result: r2(g.total / g.km) };
    for (const i of g.items)
      d.addRow([g.codigo, i.cod, i.desc, i.spec, i.cant, i.u, i.precio, N.vacio(i.precio) ? null : r2(i.cant * i.precio)]);
  }
  if (l.length) {
    const r = h.addRow(["Total"]);
    r.getCell(8).value = { formula: `SUM(H2:H${l.length + 1})`, result: suma(l) };
    r.font = { bold: true };
  }
  [4, 12].forEach(c => (h.getColumn(c).numFmt = "dd/mm/yyyy"));
  [8, 18].forEach(c => (h.getColumn(c).numFmt = "#,##0.00"));
  cab(d, [
    ["Gasto", 20],
    ["Código", 10],
    ["Material", 36],
    ["Especificación", 40],
    ["Cantidad", 11],
    ["Unidad", 10],
    ["Precio Bs", 12],
    ["Importe Bs", 13],
  ]);
  [7, 8].forEach(c => (d.getColumn(c).numFmt = "#,##0.00"));
  await DOCS.bajar(
    `Gastos y pagos ${pid ? G("proyectos", pid).codigo + " " : ""}${hoy()}.xlsx`,
    new Blob([await W.xlsx.writeBuffer()])
  );
};
