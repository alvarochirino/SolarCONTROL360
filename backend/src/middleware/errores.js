import { ErrorApi } from "../config/errores.js";

/** Convierte cualquier error en una respuesta clara, sin mostrar detalles internos. */
export function errores(e, req, res, _next) {
  if (res.headersSent) return res.end();
  if (e instanceof ErrorApi) return res.status(e.estado).json({ codigo: e.codigo, mensaje: e.message });
  if (e.status === 404) return res.status(404).json({ codigo: "no_existe", mensaje: "No existe." });
  if (e.type === "entity.too.large")
    return res.status(413).json({ codigo: "rechazado", mensaje: "El archivo o registro es demasiado grande." });
  if (e.type?.startsWith("entity.")) return res.status(400).json({ codigo: "rechazado", mensaje: "El contenido no es válido." });
  if (e.code === "23503")
    return res
      .status(409)
      .json({ codigo: "rechazado", mensaje: "El registro depende de otro que no existe o que todavía se usa." });
  // Dato que la base no admite: repetir el envío daría lo mismo, así que se rechaza y no traba la cola del dispositivo.
  if (/^(22|23)...$/.test(e.code || ""))
    return res.status(422).json({ codigo: "rechazado", mensaje: "El registro tiene un dato que no es válido." });
  console.error(req.method, req.path, e);
  res.status(500).json({ codigo: "error", mensaje: "El servidor no pudo completar el pedido." });
}
