/**
 * Perfiles de usuario y sus permisos. Los usan la interfaz y el servidor: cambiar aquí cambia ambos.
 */

export const ROLES = {
  ADMIN: ["Administrador general", "*"],
  DIRECTOR: [
    "Director técnico",
    "proyectos documentos validar_extraccion inspeccion validar_techo diseno computo aprobar_computo compra_tec cambio cambio_tec pruebas equipos actas fotos hito_avance hito_validar catalogo ia observaciones portal gasto estimar cotizar",
  ],
  SUPERVISOR: [
    "Supervisor de obra",
    "documentos inspeccion computo pedido compra_crear recepcion hito_avance hito_validar pruebas equipos actas fotos personal jornada seguridad incidentes danos cambio herramientas ia observaciones portal gasto estimar",
  ],
  TECNICO: [
    "Técnico instalador",
    "recepcion pedido inspeccion fotos hito_avance jornada seguridad incidentes danos cambio pruebas equipos observaciones gasto estimar",
  ],
  SEGURIDAD: ["Responsable de seguridad", "seguridad seg_autorizar incidentes danos fotos actas personal"],
  ALMACEN: ["Almacén", "recepcion pedido almacen herramientas equipos fotos actas danos gasto"],
  ADMINISTRACION: [
    "Administración",
    "proyectos documentos compra_crear compra_adm cambio_adm catalogo precios actas portal pagar estimar cotizar",
  ],
  CONSULTA: ["Consulta (sin perfil asignado)", ""],
};
