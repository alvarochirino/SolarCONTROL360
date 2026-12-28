/**
 * Cotizador · resultados.
 */
import { O } from "../../enlaces.js";
import { esc, num } from "../../base/formato.js";
import { bs0, minus, n0 } from "./estado.js";

/* ---------- resultado ---------- */
export const rango = (x, b) => `entre ${bs0(x * (1 - b / 100))} y ${bs0(x * (1 + b / 100))}`;

const TIP = { Alta: "ok", Media: "", Inicial: "at" };

export const sinMar = l => !["HE", "SE", "MO"].includes(l.cat);

export const cifras = r => [
  ["Paneles", `${r.d.n}`, `${n0(r.d.kwp, 2)} kWp`],
  ["Inversor", `${r.d.q > 1 ? r.d.q + " × " : ""}${n0(r.d.inv.kw, 1)} kW`, r.d.fases === 3 ? "trifásico" : "monofásico"],
  ["Genera al mes", `${n0(r.g.anual / 12)} kWh`, `margen ±${r.bg} %`],
  ...(r.g.ahorro ? [["Ahorro al mes", bs0(r.g.ahorro / 12), `cubre ${n0(r.g.cob * 100)} % del consumo`]] : []),
  ...(r.p ? [["Inversión", bs0(r.p.sf_bs), `sin factura, ±${r.p.band} %`]] : []),
  ...(r.ret ? [["Se recupera en", `${n0(r.ret, 1)} años`, "con alza de tarifa supuesta"]] : []),
  ["Techo necesario", `${n0(r.d.m2t)} m²`, `${n0(r.d.kg)} kg en total`],
];

export const tablaMat = r => {
  const g = {};
  r.ls.filter(sinMar).forEach(l => (g[l.cat] = g[l.cat] || []).push(l));
  return O.categorias()
    .filter(c => g[c[0]])
    .map(
      ([k, n]) =>
        `<h3>${esc(n)}</h3><table class="det"><tbody>${g[k].map(l => `<tr><td><b>${esc(l.desc)}</b>${l.spec ? `<br><small>${esc(l.spec)}</small>` : ""}</td><td>${num(l.req)} ${esc(l.u)}</td></tr>`).join("")}</tbody></table>`
    )
    .join("");
};

export const limpia = s =>
  /rendimiento|supuesto|excluir|lista est|dos por|un[ao] (cada|por)|ajustar|revisar|punta por|se cuenta|seg.n (dise|tipo|esp|m.d|di.m|recor)/i.test(
    s || ""
  )
    ? s
        .split(/[;.] /)
        .filter(
          q => !/rendimiento|supuesto|excluir|lista|dos por|un[ao] (cada|por)|ajustar|revisar|punta por|se cuenta|seg.n/i.test(q)
        )
        .join("; ") || "-"
    : s || "-";

export const avisos = r => (r.av.length ? `<ul class="dudas">${r.av.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : "");

export const precision = r =>
  `<p><span class="pil ${TIP[r.nivel]}">Precisión ${r.nivel.toLowerCase()}</span></p>${r.mej.length ? `<p>Para afinar el cálculo falta: ${esc(minus(r.mej))}.</p>` : `<p>Están todos los datos de campo. ${r.p && r.p.band > 12 ? "El margen del precio baja al cotizar el inversor y cargar precios en el catálogo." : "Falta la inspección del techo y la ficha de los equipos."}</p>`}`;

export const texto = r =>
  [
    `Cálculo preliminar ARQPLAN Solar`,
    `Sistema: ${r.d.n} paneles, ${n0(r.d.kwp, 2)} kWp, inversor de ${n0(r.d.kw, 1)} kW`,
    `Genera cerca de ${n0(r.g.anual / 12)} kWh al mes`,
    ...(r.g.ahorro ? [`Ahorro estimado: ${bs0(r.g.ahorro / 12)} al mes`] : []),
    ...(r.p ? [`Inversión estimada: ${rango(r.p.sf_bs, r.p.band)}, sin factura`] : []),
    `Es una estimación. El precio y el diseño se confirman con la inspección.`,
  ].join("\n");
