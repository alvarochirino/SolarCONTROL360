/**
 * Reúne el cotizador en COT.
 */
import { COT } from "../../enlaces.js";
import { VACIO, calc, entrada, fijarMemo, fijarSt } from "./estado.js";
import { nuevos, oficina } from "./oficina.js";

Object.assign(COT, {
  oficina,
  nuevos,
  calc,
  entrada,
  poner: o => {
    fijarSt({ ...VACIO, ...o });
    fijarMemo(["", null]);
  },
});
