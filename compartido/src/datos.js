/**
 * Datos base de SOLARCONTROL 360. Reúne los archivos de datos/.
 */
import * as catalogo from "./datos/catalogo.js";
import * as hitos from "./datos/hitos.js";
import * as seguridad from "./datos/seguridad.js";
import * as flujos from "./datos/flujos.js";
import * as pruebas from "./datos/pruebas.js";
import * as roles from "./datos/roles.js";
import * as techo from "./datos/techo.js";

export const DATOS = { ...catalogo, ...hitos, ...seguridad, ...flujos, ...pruebas, ...roles, ...techo };
