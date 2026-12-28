/**
 * App de campo del instalador.
 */
import { CAMPO } from "../enlaces.js";
import "./escaner.js";
import "./formularios.js";
import { SEG, consejo } from "./mensajes.js";
import { paso } from "./pasos.js";
import { nombre, saludo } from "./persona.js";
import { html } from "./vistas.js";

Object.assign(CAMPO, { html, SEG, consejo, saludo, nombre, paso });
