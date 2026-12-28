/**
 * Reúne el módulo de documentos en DOCS.
 */
import { DOCS } from "../../enlaces.js";
import { TAREAS } from "./asistente.js";
import { codigo } from "./codigos.js";
import { libro } from "./excelObra.js";
import { bajar, lib } from "./librerias.js";
import { docPdf, secciones } from "./pdf.js";

Object.assign(DOCS, { codigo, libro, docPdf, secciones, TAREAS, lib, bajar });
