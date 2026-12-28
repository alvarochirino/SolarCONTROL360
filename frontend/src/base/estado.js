/**
 * Estado en memoria: colecciones, usuario conectado y cola de envío.
 */

export const COLS = [
  "config",
  "staff",
  "proyectos",
  "extracciones",
  "inspecciones",
  "computos",
  "catalogo",
  "movimientos",
  "pedidos",
  "compras",
  "equipos",
  "hitos",
  "fotos",
  "documentos",
  "personal",
  "jornadas",
  "seguridad",
  "loto",
  "incidentes",
  "danos",
  "preventivos",
  "cambios",
  "pruebas",
  "actas",
  "observaciones",
  "herramientas",
  "gastos",
  "qrs",
  "estimaciones",
  "ia",
  "entrada",
];

export const S = {
  conectado: false, // hay una sesión del equipo abierta
  usuario: null, // { id, nombre, correo, rol, propietario… } según el servidor
  uid: null,
  owner: false,
  rol: "CONSULTA",
  rolReal: "CONSULTA",
  D: {},
  listo: false,
  lento: false,
  nombres: {},
  cuentas: [], // cuentas de acceso (sólo el propietario)
  clientes: [], // cuentas de clientes, para vincular su portal
  filtro: {},
  pend: new Map(),
  subiendo: false,
  urls: {},
};

COLS.forEach(c => (S.D[c] = new Map()));

export const L = c => [...S.D[c].values()];

export const G = (c, id) => S.D[c].get(id);

export const De = (c, pid) => L(c).filter(x => x.proyectoId === pid);
