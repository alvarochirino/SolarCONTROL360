/**
 * Entrada de la aplicación. Carga estilos, módulos y pantallas (cada uno registra sus formularios y acciones) y arranca.
 */
import * as enlaces from "./enlaces.js";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "@fontsource/barlow-semi-condensed/600.css";
import "@fontsource/barlow-semi-condensed/700.css";
import "./estilos/index.css";

import "./base/index.js";
import "./base/tablas.js";
import "./servicios/index.js";
import "./formularios/index.js";
import "./modulos/index.js";
import "./movil/index.js";
import "./web/index.js";
import "./demo/index.js";

if ("serviceWorker" in navigator && import.meta.env.PROD) navigator.serviceWorker.register("/sw.js");

// En desarrollo, B, O, GASTOS… se pueden usar desde la consola del navegador.
if (import.meta.env.DEV) Object.assign(window, enlaces, { DATOS: enlaces.B.T });

enlaces.APP.iniciar();
