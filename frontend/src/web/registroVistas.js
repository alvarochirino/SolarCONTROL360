/**
 * Registros de pantallas: V = vistas del menú, P = pestañas del expediente.
 */
import { COT, GASTOS, NOT } from "../enlaces.js";

/* ---------- pantallas generales ---------- */
export const V = {
  noticias: () => NOT.html(),
  pagos: () => GASTOS.oficina(),
  cotizador: () => COT.oficina(),
};

/* ---------- pestañas del proyecto ---------- */
export const P = {};
