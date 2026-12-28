/**
 * Registros de pantallas: V = vistas del menú, P = pestañas del expediente.
 */
import { CAMPO, COT, GASTOS, NOT } from "../enlaces.js";

/* ---------- pantallas generales ---------- */
export const V = {
  noticias: () => NOT.html(),
  campo: r => CAMPO.html(r.h),
  pagos: () => GASTOS.oficina(),
  cotizador: () => COT.oficina(),
};

/* ---------- pestañas del proyecto ---------- */
export const P = {};
