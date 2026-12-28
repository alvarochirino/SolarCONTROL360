/**
 * Parámetros generales y categorías.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { G } from "../base/estado.js";

/* ---------- configuración y catálogo ---------- */
const CFG0 = {
  empresa: "ARQPLAN SOLAR",
  direccion: "Santa Cruz de la Sierra, Bolivia",
  telefono: "",
  nit: "",
  impuesto: 0,
  contingencia: 5,
  reserva: 0,
  compraDirecta: 0,
  dcac: 1.3,
  cdc: 1.5,
  cac: 1.5,
  zonas: [],
  pesos: {},
  categorias: [],
};

export const cfg = () => ({ ...CFG0, ...(G("config", "general") || {}) });

export const categorias = () => [...T.CATEGORIAS, ...(cfg().categorias || []).map(c => [c.k, c.n, c.n.slice(0, 28)])];
