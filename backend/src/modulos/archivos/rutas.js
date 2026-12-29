import { createHash, randomBytes } from "node:crypto";
import express, { Router } from "express";
import { consulta } from "../../bd/conexion.js";
import { invalido, noExiste, noPermitido } from "../../config/errores.js";
import { conSesion, puede, soloEquipo, soloPropietario } from "../../middleware/sesion.js";
import { COLECCIONES } from "../registros/colecciones.js";
import { borrarArchivo, guardarArchivo, leerArchivo } from "./almacen.js";

export const rutasArchivos = Router();
const ID = /^[\w-]{16,64}$/;

/** El tipo se decide por el contenido, no por lo que declara el navegador. */
function tipoReal(b) {
  const h = b.subarray(0, 12), t = h.toString("latin1"); // prettier-ignore
  if (h[0] === 0xff && h[1] === 0xd8) return "image/jpeg";
  if (t.startsWith("\x89PNG")) return "image/png";
  if (t.startsWith("%PDF")) return "application/pdf";
  if (t.startsWith("RIFF") && t.slice(8) === "WEBP") return "image/webp";
  if (t.startsWith("GIF8")) return "image/gif";
  if (t.slice(4, 8) === "ftyp") return /avif/.test(t) ? "image/avif" : "image/heic";
  return null;
}

rutasArchivos.post("/", soloEquipo, express.raw({ type: () => true, limit: "25mb" }), async (req, res) => {
  if (!puede(req.usuario, ...COLECCIONES.fotos.escribe)) throw noPermitido();
  if (!Buffer.isBuffer(req.body) || !req.body.length) throw invalido("El archivo está vacío.");
  const mime = tipoReal(req.body);
  if (!mime) throw invalido("Archivo no admitido. Use una foto o un PDF.");
  const id = randomBytes(16).toString("hex");
  await guardarArchivo({
    id,
    mime,
    sha256: createHash("sha256").update(req.body).digest("hex"),
    contenido: req.body,
    usuario: req.usuario.id,
  });
  res.status(201).json({ id });
});

/** ¿Esta persona puede ver el archivo? El cliente sólo ve las fotos publicadas en su portal. */
async function puedeVer(id, u, subidoPor) {
  if (u.tipo === "CLIENTE") {
    const p = (await consulta("SELECT datos FROM obra.portal WHERE usuario_id = $1", [u.id])).rows[0];
    return !!p && (p.datos.proyectos || []).some(x => (x.fotos || []).some(f => f.a === id || f.t === id));
  }
  if (!u.proyectos || subidoPor === u.id) return true;
  const r = await consulta(
    `SELECT proyecto_id FROM obra.fotos WHERE archivo_id = $1 OR miniatura_id = $1
     UNION SELECT proyecto_id FROM obra.documentos WHERE archivo_id = $1`,
    [id]
  );
  return r.rows.some(x => u.proyectos.includes(x.proyecto_id));
}

rutasArchivos.get("/:id", conSesion, async (req, res) => {
  const { id } = req.params;
  const a = ID.test(id) && (await leerArchivo(id));
  if (!a || !a.contenido || !(await puedeVer(id, req.usuario, a.subidoPor))) throw noExiste("Ese archivo no existe.");
  res
    .set({
      "content-type": a.mime,
      "cache-control": "private, max-age=31536000, immutable",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "content-disposition": "inline",
    })
    .send(a.contenido);
});

rutasArchivos.delete("/:id", soloEquipo, soloPropietario, async (req, res) => {
  if (ID.test(req.params.id)) await borrarArchivo(req.params.id);
  res.json({ ok: true });
});
