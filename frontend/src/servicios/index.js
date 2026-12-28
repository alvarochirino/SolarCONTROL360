/**
 * Reúne los servicios de obra en O.
 */
import { O } from "../enlaces.js";
import { habil } from "@sc360/compartido/expediente.js";
import { publicar } from "../formularios/portal.js";
import { coord } from "../formularios/proyectos.js";
import { catalogo, stock } from "./almacen.js";
import { categorias, cfg } from "./configuracion.js";
import {
  atrasado,
  comp,
  ctx,
  ejecutado,
  fuentesDe,
  hid,
  insp,
  lineas,
  pedido,
  porPedir,
  presup,
  visibles,
} from "./expediente.js";
import { impedimentos, nomP } from "./personal.js";

Object.assign(O, {
  cfg,
  categorias,
  catalogo,
  stock,
  ctx,
  fuentesDe,
  lineas,
  presup,
  ejecutado,
  pedido,
  porPedir,
  atrasado,
  visibles,
  nomP,
  hid,
  habil,
  impedimentos,
  comp,
  insp,
  publicar,
  coord,
});
