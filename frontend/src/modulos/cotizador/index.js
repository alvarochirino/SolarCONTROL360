/**
 * Reúne el cotizador en COT.
 */
import { COT } from "../../enlaces.js";
import { campo } from "./campo.js";
import { VACIO, calc, entrada, fijarMemo, fijarSt } from "./estado.js";
import { nuevos, oficina } from "./oficina.js";

Object.assign(COT, {
  campo,
  oficina,
  nuevos,
  calc,
  entrada,
  poner: o => {
    fijarSt({ ...VACIO, ...o });
    fijarMemo(["", null]);
  },
});
