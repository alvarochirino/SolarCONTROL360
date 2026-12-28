/**
 * Pedidos al servidor. «definitivo» = el servidor no lo acepta y repetirlo no sirve;
 * code: sin_red | sin_sesion | debe_cambiar | rechazado…
 */
export function crearApi({ enviarArchivo }) {
  let servidor = "",
    token = "";
  const cabeceras = () => ({ "x-sc360": "1", "x-sc360-app": "movil", ...(token ? { authorization: "Bearer " + token } : {}) });

  function revisar(estado, d) {
    if (estado >= 200 && estado < 300 && d) return d;
    const code = (d && d.codigo) || "error",
      halto = ["sin_sesion", "debe_cambiar"].includes(code);
    throw Object.assign(
      new Error((d && d.mensaje) || `El servidor respondió ${estado}. Revise la dirección o intente más tarde.`),
      {
        code,
        definitivo: !halto && estado >= 400 && estado < 500 && ![401, 408, 429].includes(estado) && !!d,
      }
    );
  }
  const sinRed = () => Object.assign(new Error("No hay conexión con el servidor."), { code: "sin_red" });

  return {
    usar(x) {
      servidor = x.servidor;
      token = x.token;
    },
    /** Origen de una imagen del servidor, con la sesión en el encabezado. */
    imagen: id => ({ uri: `${servidor}/api/archivos/${encodeURIComponent(id)}`, headers: cabeceras() }),
    async pedir(metodo, ruta, cuerpo) {
      const c = new AbortController(),
        t = setTimeout(() => c.abort(), 25000);
      let r, d;
      try {
        r = await fetch(servidor + "/api" + ruta, {
          method: metodo,
          credentials: "omit",
          signal: c.signal,
          headers: { ...cabeceras(), ...(cuerpo ? { "content-type": "application/json" } : {}) },
          body: cuerpo ? JSON.stringify(cuerpo) : undefined,
        });
        d = await r.json().catch(() => null);
      } catch {
        throw sinRed();
      } finally {
        clearTimeout(t);
      }
      return revisar(r.status, d);
    },
    async subir(uri, mime) {
      let r;
      try {
        r = await enviarArchivo(uri, servidor + "/api/archivos", { ...cabeceras(), "content-type": mime });
      } catch {
        throw sinRed();
      }
      return revisar(r.estado, r.d);
    },
  };
}

/** «obras.empresa.com» → «https://obras.empresa.com». http:// sólo se admite en el instalador de pruebas. */
export function direccion(t, conHttp) {
  let s = String(t || "")
    .trim()
    .replace(/\/+$/, "");
  if (!s) throw new Error("Falta la dirección del servidor.");
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  if (!/^https?:\/\/[\w.-]+(:\d+)?$/i.test(s)) throw new Error("Revise la dirección del servidor.");
  if (!conHttp && /^http:/i.test(s)) throw new Error("El servidor debe usar https.");
  return s;
}
