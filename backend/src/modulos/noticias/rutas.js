/** Portal de noticias. Se lee sin iniciar sesión: aparece en la pantalla de acceso. */
import { Router } from "express";
import { consulta } from "../../bd/conexion.js";
import { invalido, noPermitido } from "../../config/errores.js";
import { puede, soloEquipo } from "../../middleware/sesion.js";
import { avisar } from "../registros/repositorio.js";

export const rutasNoticias = Router();
rutasNoticias.get("/", async (_req, res) =>
  res.json((await consulta("SELECT datos FROM obra.noticias WHERE id = 'portada'")).rows[0]?.datos || null)
);

rutasNoticias.put("/", soloEquipo, async (req, res) => {
  if (!puede(req.usuario, "ia")) throw noPermitido();
  const d = req.body.datos;
  if (!Array.isArray(d?.items) || d.items.length > 200 || d.items.some(n => !/^https?:\/\//.test(n.url)))
    throw invalido("Las noticias no son válidas.");
  await consulta(
    "INSERT INTO obra.noticias (id, datos) VALUES ('portada', $1) ON CONFLICT (id) DO UPDATE SET datos = excluded.datos, cambiado_en = now()",
    [JSON.stringify(d)]
  );
  await avisar({ query: consulta }, "noticias", "portada");
  res.json({ ok: true });
});
