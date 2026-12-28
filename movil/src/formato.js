/** Números, fechas y textos en formato de Bolivia, iguales a los de la web. */
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";

export const hoy = N.hoy;
export const r2 = N.r2;
export const hora = () => new Date().toTimeString().slice(0, 5);
export const nid = p => p + "-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();

export function num(n, min = 0) {
  if (n === null || n === undefined || n === "" || isNaN(n)) return "—";
  const [e, d = ""] = Math.abs(N.r2(Number(n)))
      .toFixed(2)
      .split("."),
    dec = min ? d : d.replace(/0+$/, "");
  return (n < 0 ? "-" : "") + e.replace(/\B(?=(\d{3})+$)/g, ".") + (dec ? "," + dec : "");
}
export const bs = n => "Bs " + num(Number(n) || 0, 2);
export const f10 = s => (s ? String(s).slice(0, 10).split("-").reverse().join("/") : "—");

/** «1.234,50», «1234.5» y «1.500» se entienden como en Bolivia. Vacío = null; ilegible = NaN. */
export function leerNumero(t) {
  let s = String(t ?? "").replace(/\s/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return /^-?\d*\.?\d+$|^-?\d+\.$/.test(s) ? Number(s) : NaN;
}
/** Muestra un número guardado en un campo de texto. */
export const alCampo = n => (n === null || n === undefined || n === "" ? "" : String(n).replace(".", ","));

/** dd/mm/aaaa → aaaa-mm-dd; "" si no es una fecha real. */
export function leerFecha(t) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(t || "").trim());
  if (!m) return "";
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`,
    d = new Date(iso + "T12:00:00Z");
  return isNaN(d) || d.toISOString().slice(0, 10) !== iso ? "" : iso;
}
export const horaValida = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || "");
