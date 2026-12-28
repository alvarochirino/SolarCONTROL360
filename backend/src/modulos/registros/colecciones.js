/**
 * Colecciones de la obra (una tabla cada una) y qué permisos permiten escribir en ellas.
 * Los permisos de cada perfil están en compartido/src/datos/roles.js. Basta con tener uno de la lista.
 * Las condiciones más finas (aprobar, validar, pagar) están en reglas/.
 */
const CUALQUIERA = [
  "proyectos", "documentos", "inspeccion", "computo", "compra_crear", "recepcion", "hito_avance", "pruebas", "actas", "fotos",
  "seguridad", "incidentes", "danos", "cambio", "observaciones", "herramientas", "almacen", "gasto", "pagar", "pedido",
]; // prettier-ignore

export const COLECCIONES = {
  config: { escribe: ["config", "precios"] },
  staff: { escribe: ["config"] },
  proyectos: { escribe: ["proyectos", "documentos", "portal", "fotos", "inspeccion", "hito_avance"], obra: "id" },
  extracciones: { escribe: ["documentos", "validar_extraccion"], obra: 1 },
  inspecciones: { escribe: ["inspeccion", "validar_techo"], obra: 1 },
  computos: { escribe: ["computo", "diseno", "aprobar_computo", "compra_crear"], obra: 1 },
  catalogo: { escribe: ["catalogo", "precios"] },
  movimientos: { escribe: ["almacen", "recepcion", "gasto", "pagar"] },
  pedidos: { escribe: ["pedido", "compra_crear"], obra: 1 },
  compras: { escribe: ["compra_crear", "compra_tec", "compra_adm", "recepcion"], obra: 1 },
  equipos: { escribe: ["equipos", "recepcion", "danos", "hito_validar"], obra: 1 },
  hitos: { escribe: ["hito_avance", "hito_validar"], obra: 1 },
  fotos: { escribe: CUALQUIERA, obra: 1 },
  documentos: { escribe: ["documentos", "validar_techo", "hito_avance", "recepcion", "gasto", "pagar"], obra: 1 },
  personal: { escribe: ["personal"] },
  jornadas: { escribe: ["jornada"], obra: 1 },
  seguridad: { escribe: ["seguridad", "seg_autorizar"], obra: 1 },
  loto: { escribe: ["seguridad"], obra: 1 },
  incidentes: { escribe: ["incidentes"], obra: 1 },
  danos: { escribe: ["danos"], obra: 1 },
  preventivos: { escribe: ["danos"], obra: 1 },
  cambios: { escribe: ["cambio", "cambio_tec", "cambio_adm"], obra: 1 },
  pruebas: { escribe: ["pruebas"], obra: 1 },
  actas: { escribe: CUALQUIERA, obra: 1 },
  observaciones: { escribe: ["observaciones", "gasto"], obra: 1 },
  herramientas: { escribe: ["herramientas"], obra: 1 },
  gastos: { escribe: ["gasto", "pagar"], obra: 1 },
  qrs: { escribe: ["gasto", "pagar"], obra: 1 },
  estimaciones: { escribe: ["estimar", "cotizar"] },
  ia: { escribe: ["ia"], obra: 1 },
  entrada: { escribe: [] }, // sólo escribe el cliente, desde su portal
};
