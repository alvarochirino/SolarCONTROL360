/**
 * Opciones y fechas comunes.
 */
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";

export const SN = ["Sí", "No"];

export const hoy = N.hoy;

export const hora = () => new Date().toTimeString().slice(0, 5);
