/**
 * Reúne la base en un solo objeto, B.
 */
import { B } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { agregarArchivo, blobDe, miniatura, sha, subirFotos, url } from "./archivos.js";
import { COLS, De, G, L, S } from "./estado.js";
import { $, bs, esc, f10, fh, nid, num } from "./formato.js";
import { abrir, borrador, cerrar } from "./formularios.js";
import { aviso, pintar } from "./interfaz.js";
import { local } from "./memoriaLocal.js";
import { exige, puede, veProyecto } from "./permisos.js";
import { A, F } from "./registro.js";
import { encolar, guardar, limite, pintarRed, recuperarCola, superponer, vaciar } from "./sincronizacion.js";
import { leerCuentas, nombrar, quien } from "./usuarios.js";

Object.assign(B, {
  N,
  T,
  S,
  L,
  G,
  De,
  F,
  A,
  COLS,
  esc,
  num,
  bs,
  f10,
  fh,
  nid,
  $,
  puede,
  exige,
  veProyecto,
  guardar,
  encolar,
  vaciar,
  recuperarCola,
  superponer,
  leerCuentas,
  local,
  pintar,
  pintarRed,
  aviso,
  abrir,
  cerrar,
  borrador,
  agregarArchivo,
  subirFotos,
  url,
  blobDe,
  quien,
  nombrar,
  sha,
  miniatura,
  limite,
});
