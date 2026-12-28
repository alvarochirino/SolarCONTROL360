/**
 * Cotizador · formulario en vivo.
 */
import { B } from "../../enlaces.js";
import { esc, num } from "../../base/formato.js";
import { A } from "../../base/registro.js";
import { BASES, K, PD, VACIO, aNum, fijarMas, fijarSt, guardaLocal, mas, n0, st } from "./estado.js";

/* ---------- formulario vivo: recalcula mientras se escribe ---------- */
const inp = (k, l, u = "", ay = "") =>
  `<label class="ec">${l}${u ? ` <i>${u}</i>` : ""}<input id="es-${k}" data-est="${k}" inputmode="decimal" value="${esc(st[k] ?? "")}" autocomplete="off">${ay ? `<small>${ay}</small>` : ""}</label>`;

const sel = (k, l, op, vac = "No sé", ay = "") =>
  `<label class="ec">${l}<select id="es-${k}" data-est="${k}">${vac === null ? "" : `<option value="">${vac}</option>`}${op
    .map(o => {
      const [a, b] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(a)}" ${String(st[k] ?? "") === String(a) ? "selected" : ""}>${esc(b)}</option>`;
    })
    .join("")}</select>${ay ? `<small>${ay}</small>` : ""}</label>`;

const chk = (k, l) =>
  `<label class="chk ec2"><input type="checkbox" id="es-${k}" data-est="${k}" ${st[k] ? "checked" : ""}><span>${l}</span></label>`;

const G1 = {
  factura: () =>
    inp("factura", "Importe mensual", "Bs", "El total que dice la factura") +
    inp("kwh", "Consumo del mes", "kWh", "Si lo escribe, el cálculo es más preciso"),
  techo: () =>
    inp("largo", "Largo del techo", "m") +
    inp("ancho", "Ancho del techo", "m") +
    inp("area", "O superficie libre", "m²", "Si no tiene las medidas"),
  paneles: () => inp("n", "Cantidad de paneles", "u"),
  inversor: () => inp("inv_kw", "Potencia del inversor", "kW") + inp("n_inv", "Cantidad", "u"),
  inversion: () => inp("monto", "Monto disponible", "Bs") + chk("con_factura", "El monto incluye factura"),
};

const G2 = () => {
  const b = st.base,
    r = [];
  if (b !== "factura") r.push(G1.factura());
  r.push(
    sel(
      "mes",
      "Mes de la factura",
      PD.MESES.map((m, i) => [i, m]),
      "Promedio del año"
    )
  );
  if (b !== "techo") r.push(G1.techo());
  if (b !== "inversor")
    r.push(
      sel(
        "inv_kw",
        "Inversor",
        [
          ...new Set(
            PD.param(K())
              .inversores.filter(i => (i.tipo === "Híbrido") === aNum(st.bateria) > 0)
              .map(i => i.kw)
          ),
        ]
          .sort((x, y) => x - y)
          .map(k => [String(k), num(k) + " kW"]),
        "El más conveniente"
      )
    );
  if (b !== "inversion") r.push(inp("monto", "Inversión máxima", "Bs"));
  r.push(
    sel("fases", "Suministro", [
      [1, "Monofásico 220 V"],
      [3, "Trifásico 380 V"],
    ]),
    sel("orienta", "El techo mira al", Object.keys(PD.ORI)),
    sel("sombra", "Sombras", Object.keys(PD.SOM)),
    sel("correa", "Correas del techo", ["Metal", "Madera"]),
    inp("sep", "Separación entre correas", "m"),
    inp("d_dc", "Cable: paneles a inversor", "m"),
    inp("d_ac", "Cable: inversor a tablero", "m"),
    inp("bateria", "Baterías", "kWh", "Vacío si no lleva"),
    inp("tasas", "Aseo y alumbrado en la factura", "Bs", `Si no lo sabe, se usan ${n0(PD.param(K()).tasas)} Bs`)
  );
  if (b === "factura") r.push(inp("cob", "Consumo que se quiere cubrir", "%", `Habitual: ${n0(PD.param(K()).cob)} %`));
  return r.join("");
};

const limites = () => {
  const l = [
    ["inv_kw", "inversor", v => `Sólo con inversor de ${v} kW`],
    ["monto", "inversion", v => `Hasta Bs ${v}`],
    ["bateria", "", v => `Con baterías de ${v} kWh`],
  ].filter(([k, b]) => st[k] && st.base !== b);
  return l.length
    ? `<p class="lims">${l.map(([k, , f]) => `<button data-acc="estquitar" data-args="${k}" aria-label="Quitar: ${esc(f(st[k]))}">${esc(f(st[k]))} <b>×</b></button>`).join("")}</p>`
    : "";
};

export const formulario = () =>
  `<div class="bases" role="group" aria-label="Punto de partida">${BASES.map(([k, t, d]) => `<button data-acc="estbase" data-args="${k}" aria-pressed="${st.base === k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</button>`).join("")}</div><div class="eg">${G1[st.base]()}</div>${limites()}<button class="volver" data-acc="estmas" aria-expanded="${mas}">${mas ? "Ocultar los demás datos" : "Agregar datos para mayor precisión"}</button>${mas ? `<div class="eg">${G2()}</div>` : ""}`;

document.addEventListener("input", e => {
  const k = e.target.dataset && e.target.dataset.est;
  if (!k) return;
  st[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
  guardaLocal();
  B.pintar();
});

const PROPIOS = { inversor: ["inv_kw", "n_inv"], paneles: ["n"], inversion: ["monto"] };

A.estquitar = k => {
  delete st[k];
  guardaLocal();
  B.pintar();
};

A.estbase = k => {
  if (k !== st.base) (PROPIOS[st.base] || []).forEach(q => delete st[q]);
  st.base = k;
  guardaLocal();
  B.pintar();
};

A.estmas = () => {
  fijarMas(!mas);
  B.pintar();
};

A.estnuevo = () => {
  fijarSt({ ...VACIO });
  guardaLocal();
  B.pintar();
};
