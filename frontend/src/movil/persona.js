/**
 * App de campo · nombre y saludo.
 */
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, S } from "../base/estado.js";

export const hoy = N.hoy;

export const nombre = () => {
  const f = G("staff", S.uid) || {},
    p = f.persona && G("personal", f.persona);
  return ((p ? p.nombre : S.nombres[S.uid] || "").trim().match(/^(?:(?:arq|ing|lic|dr|dra|sr|sra|tec|téc|univ)\.?\s+)?\S+/i) || [
    "",
  ])[0];
};

export const persona = () => {
  const f = G("staff", S.uid) || {};
  return f.persona ? G("personal", f.persona) : null;
};

export const saludo = () => {
  const h = new Date().getHours();
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
};
