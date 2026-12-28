/**
 * Error que se puede mostrar a la persona.
 * El código decide qué hace la aplicación: «rechazado» retira el registro de la cola de envío del dispositivo.
 */
export class ErrorApi extends Error {
  constructor(estado, codigo, mensaje) {
    super(mensaje);
    this.estado = estado;
    this.codigo = codigo;
  }
}
export const noPermitido = (m = "Su perfil no permite esta acción.") => new ErrorApi(403, "rechazado", m);
export const invalido = m => new ErrorApi(422, "rechazado", m);
export const noExiste = (m = "No existe.") => new ErrorApi(404, "no_existe", m);
