/**
 * Reúne el módulo de gastos en GASTOS.
 */
import { GASTOS } from "../../enlaces.js";
import { campo, inicio, marca } from "./campo.js";
import { LISTO, adjuntar, codigo, suma, vivos } from "./comun.js";
import { frena, oficina, pendientes, pestana } from "./oficina.js";
import { registrarQR } from "./qr.js";

Object.assign(GASTOS, {
  oficina,
  pestana,
  campo,
  inicio,
  marca,
  pendientes,
  frena,
  suma,
  vivos,
  registrarQR,
  adjuntar,
  codigo,
  LISTO,
});
