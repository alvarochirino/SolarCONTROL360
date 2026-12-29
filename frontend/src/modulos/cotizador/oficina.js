/**
 * Cotizador · pantalla de oficina.
 */
import { B, O } from "../../enlaces.js";
import { G, L } from "../../base/estado.js";
import { esc, f10, num } from "../../base/formato.js";
import { puede } from "../../base/permisos.js";
import { A } from "../../base/registro.js";
import { quien } from "../../base/usuarios.js";
import { K, PD, bs0, calc, gestiona, guardaLocal, n0, st } from "./estado.js";
import { pilE, ultimo } from "./estimaciones.js";
import { formulario } from "./formulario.js";
import { avisos, cifras, precision, rango, tablaMat, texto } from "./resultado.js";

/* ---------- escritorio: cotizador ---------- */
const sec = (t, c, b = "", s = "") =>
  `<section class="sec"><header><div><h2>${t}</h2>${s ? `<p>${s}</p>` : ""}</div><div class="bots">${b}</div></header>${c}</section>`;

const bo = (t, f, a = [], c = "") => `<button class="b ${c}" data-form="${f}" data-args="${esc(a.join("|"))}">${t}</button>`;

const ac = (t, f, a = [], c = "") => `<button class="b ${c}" data-acc="${f}" data-args="${esc(a.join("|"))}">${t}</button>`;

const tab = (h, f, c = "stack") =>
  `<div class="scroll"><table class="${c}"><thead><tr>${h.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${f.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;

function grafico(r) {
  const g = r.g.gen,
    c = r.c && r.c.mes,
    m = Math.max(...g, ...(c || [0])) * 1.12,
    W = 720,
    H = 230,
    b = 30,
    w = (W - 40) / 12,
    Y = v => H - b - (v / m) * (H - b - 14);
  return `<figure class="gme"><figcaption><span><i style="background:var(--ve2)"></i>Generación</span>${c ? `<span><i style="background:var(--az2)"></i>Consumo</span>` : ""}<span>kWh por mes</span></figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Generación${c ? " y consumo" : ""} de cada mes">${[
    0.25, 0.5, 0.75, 1,
  ]
    .map(k => {
      const v = (m / 1.12) * k;
      return `<line x1="40" x2="${W}" y1="${Y(v)}" y2="${Y(v)}"/><text x="34" y="${Y(v) + 5}" text-anchor="end">${n0(v)}</text>`;
    })
    .join("")}${g
    .map((v, i) => {
      const x = 40 + i * w;
      return `<rect x="${x + w * 0.14}" y="${Y(v)}" width="${c ? w * 0.34 : w * 0.7}" height="${H - b - Y(v)}" fill="var(--ve2)"><title>${PD.MESES[i]}: genera ${n0(v)} kWh</title></rect>${c ? `<rect x="${x + w * 0.52}" y="${Y(c[i])}" width="${w * 0.34}" height="${H - b - Y(c[i])}" fill="var(--az2)"><title>${PD.MESES[i]}: consume ${n0(c[i])} kWh</title></rect>` : ""}<text x="${x + w / 2}" y="${H - 9}" text-anchor="middle">${PD.MESES[i]}</text>`;
    })
    .join("")}</svg></figure>`;
}

function alternativas(r) {
  const e = r.e,
    b = { ...e, base: "paneles", n_inv: null, monto: null, inv_kw: e.base === "inversor" ? e.inv_kw : e.inv_kw || null },
    v = new Map();
  for (const k of [-4, -2, 0, 2, 4]) {
    const n = r.d.n + k;
    if (n < 2) continue;
    const q = k ? PD.estimar({ ...b, n, fases: e.fases || r.d.fases }, K(), O.catalogo()) : r;
    if (!q.falta && !v.has(q.d.n)) v.set(q.d.n, q);
  }
  return tab(
    ["Paneles", "Inversor", "Generación al año", "Cobertura", "Precio sin factura", "Se recupera en", ""],
    [...v.values()].map(q => [
      `<b>${q.d.n}</b> · ${n0(q.d.kwp, 2)} kWp`,
      `${q.d.q > 1 ? q.d.q + " × " : ""}${n0(q.d.inv.kw, 1)} kW`,
      `${n0(q.g.anual)} kWh`,
      q.g.cob ? `${n0(q.g.cob * 100)} %` : "—",
      q.p ? bs0(q.p.sf_bs) : "—",
      q.ret ? `${n0(q.ret, 1)} años` : "—",
      q === r
        ? `<span class="pil ok">Elegida</span>`
        : q.T && q.d.n > q.T.cap
          ? "No entra en el techo"
          : ac("Usar", "estusar", [q.d.n], "chico"),
    ])
  );
}

A.estusar = n => {
  st.base = "paneles";
  st.n = String(n);
  st.monto = "";
  st.n_inv = "";
  guardaLocal();
  B.pintar();
};

function costos(r) {
  const p = r.p,
    k = r.K;
  return tab(
    ["Partida", "Costo USD", "Origen", "Margen de error"],
    [
      ...p.part.map(q => [esc(q.n), num(q.usd), esc(q.src), `±${q.err} %`]),
      ["<b>Costo directo</b>", `<b>${num(p.cd)}</b>`, "", ""],
      [`Imprevistos, ${num(k.imp)} %`, num(p.im), "", ""],
      [`Comisión sobre productos, ${num(k.com)} %`, num(p.com), "", ""],
      [`Margen sobre servicios, ${num(k.mar)} %`, num(p.mar), "", ""],
      ["Recargo de los imprevistos", num(p.rim), "", ""],
      ["<b>Precio sin factura</b>", `<b>${num(p.sf)}</b>`, bs0(p.sf_bs), `±${p.band} %`],
    ]
  );
}

export function oficina() {
  const r = calc(),
    k = K(),
    l = L("estimaciones")
      .filter(x => !x.anulada)
      .sort((a, b) => (b.actualizadoEn || b.creadoEn).localeCompare(a.actualizadoEn || a.creadoEn)),
    x = ultimo && G("estimaciones", ultimo),
    ve = puede("precios") || puede("computo"),
    nv = l.filter(q => q.estado === "CAMPO").length;
  return (
    (k ? "" : `<p class="alerta">Faltan los precios y márgenes. Sin ellos se calcula el sistema, pero no el precio.</p>`) +
    `<div class="cotz"><section class="sec"><header><div><h2>Cotizador</h2><p>${x ? `Trabajando en: ${esc(x.cliente)}` : "Elija el dato que tiene. El resto se calcula solo."}</p></div><div class="bots">${ac(x ? "Cerrar y empezar otro" : "Limpiar", "estsoltar", [], "chico")}</div></header>${formulario()}</section><section class="sec"><header><div><h2>Resultado</h2></div><div class="bots">${r.falta ? "" : `<a class="b" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto(r))}">Compartir por WhatsApp</a>` + bo(gestiona() ? "Guardar" : "Enviar a la oficina", "estguardar", [], gestiona() ? "" : "pri") + (gestiona() ? bo("Emitir cotización", "cotizacion", [], "pri") : "")}</div></header>${
      r.falta
        ? `<div class="vacio" role="status"><p>${esc(r.falta)}</p></div>`
        : `<ul class="cif">${cifras(r)
            .map(([a, b, c]) => `<li><small>${a}</small><b>${b}</b><small>${c}</small></li>`)
            .join(
              ""
            )}</ul>${precision(r)}${avisos(r)}${r.p ? `<p>Con factura: <b>${bs0(r.p.cf_bs)}</b>. El precio final puede quedar ${rango(r.p.sf_bs, r.p.band)} sin factura.</p>` : ""}`
    }</section></div>` +
    (r.falta
      ? ""
      : sec("Energía de cada mes", grafico(r)) +
        sec("Comparar tamaños", alternativas(r)) +
        sec(
          "Diseño eléctrico preliminar",
          `<dl class="kv">${[
            ["Inversor", esc(r.d.inv.m)],
            ["Relación DC/AC", num(r.d.ratio)],
            ["Strings", `${r.d.str.ns.join(" + ")} paneles`],
            ["Tensión máxima en frío", `${n0(r.d.str.voc)} V de ${n0(r.d.inv.vdc)} V`],
            ["Interruptor AC", `${r.d.brk} A`],
            ["Cable AC", `${r.d.sa} mm², caída ${num(r.d.ca)} %`],
            ["Cable solar", `${r.d.sd} mm², caída ${num(r.d.cd)} %`],
            ["Distribución", `${r.d.filas} fila${r.d.filas > 1 ? "s" : ""}, panel ${r.d.vert ? "vertical" : "horizontal"}`],
            ["Categoría", r.categoria],
          ]
            .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
            .join("")}</dl>`
        ) +
        (ve && r.p
          ? sec(
              "Costos y margen",
              costos(r),
              ac("Excel interno", "estxls"),
              "Sólo para la oficina. No sale en la cotización del cliente."
            )
          : "") +
        sec("Equipos y materiales", tablaMat(r))) +
    sec(
      "Cálculos y cotizaciones",
      l.length
        ? tab(
            ["Cliente", "Sistema", "Precio", "Estado", ""],
            l
              .slice(0, 80)
              .map(q => [
                `<b>${esc(q.cliente)}</b><br><small>${esc([q.numero, q.direccion, quien(q.creadoPor)].filter(Boolean).join(" · "))}</small>`,
                `${n0(q.r.kwp, 2)} kWp, ${q.r.n} paneles<br><small>${f10(q.fecha)}</small>`,
                q.r.sf ? bs0(q.r.sf) : "—",
                pilE(q),
                `<div class="bots">${ac("Abrir", "estabrir", [q.id], "chico")}${q.foto ? ac("PDF", "cotpdf", [q.id], "chico") : ""}${q.estado === "COTIZADA" && puede("proyectos") ? ac("Crear obra", "cotobra", [q.id], "chico pri") : ""}${q.estado === "PROYECTO" ? `<a class="b chico" href="#p-${esc(q.proyectoId)}-resumen">Ver obra</a>` : gestiona() ? bo("Descartar", "estanular", [q.id], "chico") : ""}</div>`,
              ])
          )
        : `<div class="vacio"><p>Todavía no hay cálculos guardados.</p></div>`,
      "",
      nv ? `${nv} enviado${nv > 1 ? "s" : ""} desde campo sin cotizar.` : ""
    ) +
    (puede("precios") ? parametros() : "")
  );
}

/* ---------- parámetros comerciales (base interna) ---------- */
function parametros() {
  const k = K();
  return sec(
    "Precios y márgenes",
    k
      ? `<dl class="kv">${[
          ["Tipo de cambio", `${num(k.tc)} Bs/USD`],
          ["Comisión sobre productos", num(k.com) + " %"],
          ["Margen sobre servicios", num(k.mar) + " %"],
          ["Imprevistos", num(k.imp) + " %"],
          ["Impuestos si se factura", num(k.tax) + " %"],
          ["Alza anual de tarifa", num(k.alza) + " %"],
          ["Panel de referencia", `${esc(k.panel.m)}, ${num(k.usd_panel)} USD`],
          ["Recurso solar", `${num(k.hsp.reduce((a, x) => a + x, 0) / 12)} kWh/m² al día`],
        ]
          .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
          .join(
            ""
          )}</dl><p><small>${esc(k.fuente || "")} ${esc(k.hsp_fuente || "")}</small></p><h3>Inversores disponibles</h3>${tab(
          ["Modelo", "Potencia", "Tipo", "Costo USD", ""],
          k.inversores.map((i, j) => [
            esc(i.m),
            `${num(i.kw)} kW, ${i.f === 3 ? "trifásico" : "monofásico"}`,
            i.tipo,
            `${num(i.usd)}${i.ref ? " (por cotizar)" : ""}`,
            bo("Editar", "invcom", [j], "chico"),
          ])
        )}`
      : `<div class="vacio"><p>Cargue aquí el tipo de cambio, los márgenes y los costos.</p></div>`,
    (k ? bo("Agregar inversor", "invcom", ["nuevo"]) : "") + bo(k ? "Editar" : "Cargar", "comercial", [], "pri"),
    "Los lee sólo el equipo interno."
  );
}

export const nuevos = () => (gestiona() ? L("estimaciones").filter(x => x.estado === "CAMPO" && !x.anulada).length : 0);
