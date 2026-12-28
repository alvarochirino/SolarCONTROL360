/**
 * Reglas que el servidor comprueba al guardar, además de los permisos de colecciones.js.
 * Cada regla recibe { antes, ahora, nuevo, cambios, usuario, demo, proyecto, puede, c, repo } y lanza un error si no se cumple.
 */
import { configuracion, equipos, estimaciones, movimientos, proyectos, staff } from "./generales.js";
import { gastos } from "./gastos.js";
import { hitos } from "./hitos.js";
import { cambios, compras } from "./pasos.js";
import { pedidos } from "./pedidos.js";
import { actas, seguridad } from "./seguridad.js";
import { computos, extracciones, inspecciones } from "./tecnicas.js";

export const REGLAS = {
  config: configuracion, staff, proyectos, movimientos, estimaciones,
  extracciones, inspecciones, computos,
  equipos, hitos, pedidos, compras, cambios, seguridad, actas, gastos,
}; // prettier-ignore
