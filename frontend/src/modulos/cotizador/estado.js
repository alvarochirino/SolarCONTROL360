/**
 * Cotizador · datos del cálculo en curso.
 */
import { O } from "../../enlaces.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { PREDIM } from "@sc360/compartido/predim.js";
import { G } from "../../base/estado.js";
import { num } from "../../base/formato.js";
import { puede } from "../../base/permisos.js";

export const hoy = N.hoy;

export const PD = PREDIM;

export const r2 = N.r2;

export const K = () => G("config", "comercial");

export const gestiona = () => puede("cotizar");

export const n0 = (x, d = 0) => num(x, d);

export const bs0 = x => "Bs " + Math.round(x || 0).toLocaleString("es-BO");

export const BASES = [
  ["factura", "Factura de luz", "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"],
  ["techo", "Superficie de techo", "M3 12 12 4l9 8M6 10v10h12V10"],
  ["paneles", "Cantidad de paneles", "M4 5h16l1 12H3zM4 11h17M12 5v12M12 17v4M8 21h8"],
  ["inversor", "Inversor", "M5 3h14v18H5zM8 7h8v5H8zM9 16h.1M12 16h.1M15 16h.1"],
  ["inversion", "Monto de inversión", "M3 7h18v11H3zM12 10a2.500 2.500 0 1 0 .1 0M6 10v5M18 10v5"],
];

export const VACIO = { base: "factura" };

export let st = { ...VACIO };

export let mas = false;

try {
  const g = JSON.parse(localStorage.getItem("sc360-est") || "null");
  if (g && g.base) st = g;
} catch {}

export const guardaLocal = () => {
  try {
    localStorage.setItem("sc360-est", JSON.stringify(st));
  } catch {}
};

const MIL = ["factura", "monto", "kwh", "area"];

export const aNum = (s, mil) => {
  let t = String(s ?? "")
    .trim()
    .replace(/\s/g, "");
  if (mil && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (t === "") return null;
  const v = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  return isFinite(v) ? v : null;
};

const NUMS = [
  "factura",
  "kwh",
  "tasas",
  "mes",
  "area",
  "largo",
  "ancho",
  "n",
  "inv_kw",
  "n_inv",
  "monto",
  "bateria",
  "d_dc",
  "d_ac",
  "d_pt",
  "sep",
  "fases",
  "cob",
  "filas",
];

export const entrada = () => {
  const e = {};
  for (const k in st) {
    if (st[k] === "" || st[k] === undefined) continue;
    e[k] = NUMS.includes(k) ? aNum(st[k], MIL.includes(k)) : st[k];
  }
  return e;
};

export let memo = ["", null];

export const calc = (e = entrada()) => {
  const c = O.catalogo(),
    k = JSON.stringify([e, K(), c.map(m => m.precio)]);
  if (memo[0] !== k) {
    let r;
    try {
      r = PD.estimar(e, K(), c);
    } catch (x) {
      console.error(x);
      r = { falta: "No se pudo calcular con esos datos: " + x.message };
    }
    memo = [k, r];
  }
  return memo[1];
};

export const minus = l => l.map(t => t[0].toLowerCase() + t.slice(1)).join(", ");

/** Cambia «mas» desde otros módulos (una importación es de sólo lectura). */
export const fijarMas = v => (mas = v);

/** Cambia «st» desde otros módulos (una importación es de sólo lectura). */
export const fijarSt = v => (st = v);

/** Cambia «memo» desde otros módulos (una importación es de sólo lectura). */
export const fijarMemo = v => (memo = v);
