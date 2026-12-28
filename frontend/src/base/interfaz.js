/**
 * Avisos en pantalla y repintado.
 */
import { APP } from "../enlaces.js";
import { cargarLocales } from "./archivos.js";
import { S } from "./estado.js";
import { $ } from "./formato.js";
import { nombrar } from "./usuarios.js";

/* ---------- interfaz: avisos, diálogo, formularios ---------- */
let ta;

export function aviso(t, malo) {
  const e = $("#aviso");
  e.textContent = t;
  e.className = "ver" + (malo ? " malo" : "");
  clearTimeout(ta);
  ta = setTimeout(() => (e.className = ""), malo ? 6500 : 3200);
}

let raf;

export const pintar = () => {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    APP.render();
    if (S.falta && S.falta.size) {
      const f = [...S.falta];
      S.falta.clear();
      nombrar(f);
    }
    cargarLocales();
  });
};
