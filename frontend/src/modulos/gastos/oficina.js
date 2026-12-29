/**
 * Gastos · pantalla de pagos de la oficina.
 */
import { gastosAbiertos } from "@sc360/compartido/expediente.js";
import { O } from "../../enlaces.js";
import { G, S } from "../../base/estado.js";
import { bs, esc, f10, num } from "../../base/formato.js";
import { puede } from "../../base/permisos.js";
import { LISTO, PAGABLE, TIPO, ac, bo, hoy, orden, r2, suma, vivos } from "./comun.js";
import { usos } from "./existencias.js";
import { ficha } from "./ficha.js";
import { imgQR, qrs } from "./qr.js";

/* ---------- pantallas ---------- */
const sec = (t, c, b = "", s = "") =>
  `<section class="sec"><header><div><h2>${t}</h2>${s ? `<p>${s}</p>` : ""}</div><div class="bots">${b}</div></header>${c}</section>`;

const vac = t => `<div class="vacio"><p>${t}</p></div>`;

export function oficina() {
  const l = vivos(),
    pp = l.filter(g => PAGABLE.includes(g.estado)).sort((a, b) => a.creadoEn.localeCompare(b.creadoEn)),
    mes = hoy().slice(0, 7),
    pm = l.filter(g => LISTO.includes(g.estado) && g.pago.fecha.startsWith(mes)),
    en = l.filter(g => g.estado === "ORDEN"),
    ob = l.filter(g => g.estado === "OBSERVADO"),
    gr = new Map();
  pp.forEach(g => {
    const k = g.estado === "RECLAMO" ? g.id : g.proyectoId + "|" + g.qrId;
    gr.set(k, [...(gr.get(k) || []), g]);
  });
  return (
    sec(
      "Pagos por QR",
      `<div class="dine"><div><span>Por pagar</span><b>${bs(suma(pp))}</b></div><div><span>Pagado este mes</span><b>${bs(suma(pm))}</b></div><div><span>Transportes por entregar</span><b>${bs(suma(en))}</b></div></div>`,
      ac("Reporte Excel", "xlsgastos", [""]),
      "Cada gasto llega con su respaldo y su QR. El pago se hace en la app del banco y aquí se guarda el comprobante."
    ) +
    sec(
      "Por pagar",
      [...gr.values()]
        .map(gs => {
          const q = G("qrs", gs[0].qrId),
            p = G("proyectos", gs[0].proyectoId);
          return `<div class="grupo"><div class="gcab"><div><b>${esc(q ? q.titular : "Sin QR")}</b><small>${esc(p.codigo)} · ${esc(p.cliente)}</small></div><b class="monto">${bs(suma(gs))}</b>${gs.length > 1 && puede("pagar") ? bo(`Pagar los ${gs.length} juntos`, "pagar", [gs.map(g => g.id).join(",")], "pri") : ""}</div>${gs.map(g => ficha(g, { oficina: 1 })).join("")}</div>`;
        })
        .join("") || vac("No hay pagos pendientes.")
    ) +
    (ob.length ? sec("Devueltos al instalador", ob.map(g => ficha(g, { obra: 1 })).join("")) : "") +
    (en.length ? sec("Transportes por entregar", en.map(g => ficha(g, { obra: 1 })).join("")) : "") +
    sec(
      "Pagos realizados",
      tabla(
        ["Pago", "Obra", "Para", "Monto", "Recibido"],
        l
          .filter(g => LISTO.includes(g.estado))
          .sort((a, b) => String(b.pago.en || "").localeCompare(a.pago.en || ""))
          .slice(0, 60)
          .map(g => [
            `${f10(g.pago.fecha)}<br><small>${esc(g.pago.metodo)} ${esc(g.pago.trans)}</small>`,
            `<a href="#p-${esc(g.proyectoId)}-gastos">${esc(g.codigo)}</a><br><small>${TIPO[g.tipo]}</small>`,
            esc((G("qrs", g.qrId) || {}).titular || g.proveedor),
            bs(g.total),
            g.estado === "CONFIRMADO" ? "Confirmado" : "Sin confirmar",
          ])
      ) || vac("Todavía no hay pagos registrados.")
    )
  );
}

const tabla = (c, f) =>
  f.length
    ? `<div class="scroll"><table class="stack"><thead><tr>${c.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${f.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
    : "";

export function pestana(x) {
  const pid = x.p.id,
    l = vivos(pid).sort(orden),
    pg = l.filter(g => LISTO.includes(g.estado)),
    pe = l.filter(g => ["ENVIADO", "OBSERVADO", "RECLAMO", "ORDEN"].includes(g.estado)),
    us = usos(pid),
    cat = O.catalogo(1),
    tr = l.filter(g => g.tipo === "TRANSPORTE"),
    pu = puede("gasto") && !x.p.cerrado,
    qs = qrs(pid),
    km = r2(tr.reduce((a, g) => a + (g.km || 0), 0)),
    con = Object.entries(us).filter(([, u]) => u.uso);
  return (
    sec(
      "Gastos de la obra",
      `<div class="dine"><div><span>Pagado</span><b>${bs(suma(pg))}</b></div><div><span>Pendiente de pago</span><b>${bs(suma(pe))}</b></div><div><span>Transporte${km ? `, ${num(km)} km` : ""}</span><b>${bs(suma(tr))}</b></div></div>`,
      pu
        ? bo("Material usado", "uso", [pid]) +
            bo("Orden de transporte", "transporte", [pid]) +
            bo("Registrar compra", "gasto", [pid], "pri")
        : ""
    ) +
    sec(
      "QR de cobro",
      qs.length
        ? `<div class="qrs">${qs.map(q => `<div><button data-form="verqr" data-args="${esc(q.id)}" aria-label="Ver QR de ${esc(q.titular)}">${imgQR(q, "qrm")}</button><p><b>${esc(q.titular)}</b><br><small>${esc([q.rol, q.banco].filter(Boolean).join(" · "))}</small>${q.pred ? `<br><span class="pil ok">Predeterminado</span>` : ""}</p>${pu ? `<div class="bots">${q.pred ? "" : ac("Predeterminar", "qrpred", [q.id], "chico")}${ac("Retirar", "qrbaja", [q.id], "chico")}</div>` : ""}</div>`).join("")}</div>`
        : vac("Todavía no hay un QR cargado para esta obra."),
      pu ? bo("Cargar QR", "qr", [pid]) : ""
    ) +
    sec(
      "Movimientos",
      l.map(g => ficha(g)).join("") || vac("Sin gastos registrados."),
      l.length ? ac("Reporte Excel", "xlsgastos", [pid]) : ""
    ) +
    (con.length
      ? sec(
          "Material usado en la obra",
          tabla(
            ["Material", "Recibido", "Usado", "Queda"],
            con.map(([c, u]) => {
              const m = cat.find(k => k.cod === c) || {};
              return [`<b>${esc(c)}</b> ${esc(m.desc)}`, `${num(u.rec)} ${esc(m.u)}`, num(u.uso), num(r2(u.rec - u.uso))];
            })
          )
        )
      : "")
  );
}

export const pendientes = pid => {
  const o = [];
  for (const g of vivos(pid)) {
    if (g.estado === "ENVIADO" && puede("pagar")) o.push([`Pagar ${bs(g.total)}: ${g.codigo}`, "pagos"]);
    if (g.estado === "RECLAMO") o.push([`Pago no recibido: ${g.codigo}`, "pagos", 1]);
    if (g.estado === "ORDEN" && g.fecha < hoy()) o.push([`Transporte sin entregar: ${g.codigo}`, `p-${pid}-gastos`]);
    if (g.estado === "PAGADO" && g.creadoPor === S.uid)
      o.push([`Confirmar el pago de ${bs(g.total)}: ${g.codigo}`, `p-${pid}-gastos`]);
    if (g.estado === "OBSERVADO") o.push([`Gasto por corregir: ${g.codigo}`, `p-${pid}-gastos`]);
  }
  return o;
};

export const frena = pid => gastosAbiertos(vivos(pid));
