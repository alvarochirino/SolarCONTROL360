/**
 * Checklist previo, bloqueo eléctrico (LOTO), incidentes y riesgos.
 */

// Checklist previo. critico = si no cumple, no se autoriza el trabajo. ambito: G general, A altura, E eléctrico
export const CHECK = [
  ["riesgos", "Evaluación de riesgos realizada con la cuadrilla", "G", 1],
  ["autoriza", "Autorización de trabajo emitida", "G", 1],
  ["arnes", "Arneses inspeccionados y sin daño", "A", 1],
  ["linea", "Líneas de vida inspeccionadas", "A", 1],
  ["anclaje", "Puntos de anclaje verificados", "A", 1],
  ["escalera", "Escaleras en buen estado y aseguradas", "A", 1],
  ["area", "Área delimitada y señalizada", "G", 1],
  ["clima", "Condiciones climáticas aptas", "G", 1],
  ["lluvia", "Sin lluvia ni riesgo inmediato de lluvia", "A", 1],
  ["viento", "Viento dentro del límite del plan de trabajo", "A", 1],
  ["superficie", "Superficie seca y no resbaladiza", "A", 1],
  ["terceros", "Terceros fuera del área de trabajo", "G", 0],
  ["ninos", "Acceso de niños y mascotas controlado", "G", 0],
  ["lineas", "Distancia segura a líneas e instalaciones eléctricas", "G", 1],
  ["energizados", "Circuitos energizados identificados", "E", 1],
  ["epp", "Equipo de protección completo para cada persona", "G", 1],
  ["rescate", "Plan de rescate conocido por la cuadrilla", "A", 1],
  ["comunica", "Comunicación con el responsable confirmada", "G", 0],
];

export const LOTO = [
  ["fuentes", "Fuentes de energía identificadas (red, paneles, baterías)"],
  ["desconexion", "Desconexión realizada en la secuencia definida"],
  ["bloqueo", "Bloqueo colocado"],
  ["etiqueta", "Etiqueta colocada con nombre y hora"],
  ["ausencia", "Ausencia de tensión verificada con instrumento comprobado"],
  ["identifica", "Circuitos DC y AC identificados"],
  ["contacto", "Protección contra contactos eléctricos colocada"],
  ["arco", "Protección frente a arco eléctrico evaluada"],
  ["senal", "Señalización eléctrica colocada"],
  ["autorizado", "Trabajo autorizado por el responsable"],
];

export const INCIDENTES = [
  "Acto inseguro",
  "Condición insegura",
  "Casi accidente",
  "Accidente",
  "Daño material",
  "Riesgo eléctrico",
  "Riesgo de caída",
  "Riesgo de incendio",
];

export const CAUSAS = [
  "Terceros",
  "Niños",
  "Mascotas",
  "Personal ajeno a la instalación",
  "Manipulación indebida",
  "Condiciones climáticas",
  "Vandalismo",
  "Accidente",
  "Deficiencia de almacenamiento",
];

export const PREVENTIVOS = [
  "Niños manipulando equipos",
  "Materiales almacenados sin protección",
  "Cables expuestos",
  "Inversor sin ventilación adecuada",
  "Baterías accesibles a terceros",
  "Filtraciones",
  "Canalizaciones expuestas",
  "Herramientas abandonadas",
  "Equipos sin protección mecánica",
  "Vegetación que puede afectar la instalación",
];
