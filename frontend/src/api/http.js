/**
 * Pedidos al servidor. Los errores llevan «code»:
 * unavailable = sin conexión (se reintenta) · rechazado = el servidor no lo acepta · sin_sesion = hay que volver a entrar.
 */
export class ErrorApi extends Error {
  constructor(code, mensaje) {
    super(mensaje);
    this.code = code;
  }
}

let alPerderSesion = () => {};
export const cuandoPierdaSesion = fn => (alPerderSesion = fn);

export async function pedir(metodo, ruta, cuerpo, { binario = false } = {}) {
  let r;
  try {
    r = await fetch("/api" + ruta, {
      method: metodo,
      credentials: "same-origin",
      headers: {
        "x-sc360": "1",
        ...(cuerpo === undefined
          ? {}
          : { "content-type": binario ? cuerpo.type || "application/octet-stream" : "application/json" }),
      },
      body: cuerpo === undefined ? undefined : binario ? cuerpo : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi("unavailable", "Sin conexión con el servidor.");
  }
  const d = await r.json().catch(() => null);
  if (r.ok) return d;
  const code = (d && d.codigo) || (r.status >= 500 ? "unavailable" : "error");
  if (code === "sin_sesion") alPerderSesion();
  throw new ErrorApi(
    r.status >= 500 && code === "error" ? "unavailable" : code,
    (d && d.mensaje) || `El servidor respondió ${r.status}.`
  );
}
