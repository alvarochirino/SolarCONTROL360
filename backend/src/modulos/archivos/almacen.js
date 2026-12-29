/** Dónde se guarda el contenido de fotos y PDF: PostgreSQL o una carpeta (volumen). */
import fs from "node:fs/promises";
import path from "node:path";
import { consulta } from "../../bd/conexion.js";
import { entorno } from "../../config/entorno.js";

const { almacen, carpeta } = entorno.archivos;
const ruta = id => path.join(carpeta, id.slice(0, 2), id);

export async function guardarArchivo({ id, mime, sha256, contenido, usuario }, c = { query: consulta }) {
  if (almacen === "disco") {
    await fs.mkdir(path.dirname(ruta(id)), { recursive: true });
    await fs.writeFile(ruta(id), contenido);
  }
  await c.query(
    "INSERT INTO obra.archivos (id, mime, bytes, sha256, contenido, subido_por) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING",
    [id, mime, contenido.length, sha256, almacen === "bd" ? contenido : null, usuario]
  );
}

export async function leerArchivo(id) {
  const a = (await consulta("SELECT mime, contenido, subido_por FROM obra.archivos WHERE id = $1", [id])).rows[0];
  if (!a) return null;
  return { mime: a.mime, subidoPor: a.subido_por, contenido: a.contenido || (await fs.readFile(ruta(id)).catch(() => null)) };
}

export async function borrarArchivo(id) {
  await consulta("DELETE FROM obra.archivos WHERE id = $1", [id]);
  await fs.rm(ruta(id), { force: true });
}
