/**
 * Pruebas eléctricas y tipos de acta.
 */

// Pruebas: [clave, nombre, unidad, comparación, obligatoria, condición]
export const PRUEBAS = [
  ["estructura", "Inspección de estructuras", "", "conforme", 1],
  ["fijaciones", "Verificación de fijaciones", "", "conforme", 1],
  ["torque", "Torque de conexiones", "N·m", "rango", 1],
  ["polaridad", "Polaridad de circuitos", "", "conforme", 1],
  ["continuidad", "Continuidad de conductores de protección", "Ω", "max", 1],
  ["aislamiento", "Resistencia de aislamiento", "MΩ", "min", 1],
  ["tierra", "Resistencia de puesta a tierra", "Ω", "max", 1],
  ["voc", "Tensión de circuito abierto por string", "V", "rango", 1],
  ["isc", "Corriente de cortocircuito", "A", "rango", 0],
  ["protecciones", "Verificación de protecciones", "", "conforme", 1],
  ["inversor", "Prueba funcional del inversor", "", "conforme", 1],
  ["comunicacion", "Comunicación y monitoreo", "", "conforme", 1],
  ["bateria", "Prueba de baterías", "", "conforme", 0, "bateria"],
  ["generacion", "Parámetros de generación", "kW", "rango", 0],
].map(([k, nombre, u, cmp, obl, cond]) => ({ k, nombre, u, cmp, obl, cond }));

export const ACTAS = [
  ["REC_EQ", "Acta de recepción de equipos"],
  ["REC_MAT", "Acta de recepción de materiales"],
  ["INSP", "Acta de inspección técnica"],
  ["TECHO", "Acta de auditoría de techo"],
  ["INICIO", "Acta de inicio de obra"],
  ["PROV", "Acta de entrega provisional"],
  ["DEF", "Acta de entrega definitiva"],
  ["MARCHA", "Acta de puesta en marcha"],
  ["PRUEBAS", "Acta de pruebas eléctricas"],
  ["CONF", "Acta de conformidad del cliente"],
  ["OBS", "Acta de observaciones pendientes"],
  ["DEVOL", "Acta de devolución de herramientas"],
  ["INCID", "Informe de incidentes"],
  ["DANOS", "Informe de daños"],
  ["CAMBIO", "Orden de cambio"],
  ["CIERRE", "Informe de cierre de proyecto"],
];
