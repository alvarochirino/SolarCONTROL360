/**
 * Formato de textos, números y fechas (es-BO).
 */
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";

export const esc = s =>
  String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const num = (n, d = 2) =>
  N.vacio(n) || isNaN(n) ? "—" : Number(n).toLocaleString("es-BO", { minimumFractionDigits: 0, maximumFractionDigits: d });

export const bs = n => "Bs " + (Number(n) || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const f10 = s => (s ? String(s).slice(0, 10).split("-").reverse().join("/") : "—");

export const fh = s => {
  if (!s) return "—";
  const d = new Date(s);
  return isNaN(d)
    ? esc(s)
    : d.toLocaleString("es-BO", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
};

export const nid = p => p + "-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();

export const $ = s => document.querySelector(s);
