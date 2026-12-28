/**
 * Pantalla · reportes.
 */
import { acc, sec } from "../componentes.js";
import { V } from "../registroVistas.js";

V.reportes = () =>
  sec(
    "Reportes",
    `<div class="rep">${[
      ["Obras", "Estado, avance, presupuesto y recepción de cada obra", "xlsobras", "Excel"],
      ["Materiales faltantes", "Lo que falta pedir en todas las obras con cómputo aprobado", "xlsfaltantes", "Excel"],
      ["Respaldo completo", "Todos los registros en un archivo. No incluye las fotos ni los documentos", "respaldo", "JSON"],
    ]
      .map(([a, b, c, d]) => `<div><h3>${a}</h3><p>${b}</p>${acc("Descargar " + d, c, [])}</div>`)
      .join("")}</div>`,
    "",
    "La matriz de 16 hojas y las actas se generan dentro de cada proyecto."
  );
