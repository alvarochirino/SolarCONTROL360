/** Portal del cliente: ve su resumen publicado y envía mensajes. Nada más. */
import { Router } from "express";
import { consulta, transaccion } from "../../bd/conexion.js";
import { invalido, noExiste, noPermitido } from "../../config/errores.js";
import { conSesion, puede, soloEquipo } from "../../middleware/sesion.js";
import { avisar } from "../registros/repositorio.js";

export const rutasPortal = Router();
rutasPortal.use(conSesion);

rutasPortal.get("/mio", async (req, res) => {
  const p = (await consulta("SELECT datos FROM obra.portal WHERE usuario_id = $1", [req.usuario.id])).rows[0];
  const e = (await consulta("SELECT datos FROM obra.entrada WHERE id = $1", [req.usuario.id])).rows[0];
  res.json({ portal: p?.datos || null, entrada: e?.datos || null });
});

rutasPortal.post("/mensajes", async (req, res) => {
  const { pid, tipo } = req.body, texto = String(req.body.texto || "").trim().slice(0, 1500), u = req.usuario; // prettier-ignore
  if (!texto || !["OBSERVACION", "CONFORMIDAD"].includes(tipo)) throw invalido("Escriba su observación.");
  const datos = await transaccion(async c => {
    const p = (await c.query("SELECT datos FROM obra.portal WHERE usuario_id = $1", [u.id])).rows[0];
    if (!p || !p.datos.proyectos.some(x => x.id === pid)) throw noPermitido("Ese proyecto no es suyo.");
    await c.query("INSERT INTO obra.entrada (id, datos) VALUES ($1, $2) ON CONFLICT DO NOTHING", [
      u.id,
      JSON.stringify({ id: u.id, mensajes: [] }),
    ]);
    const e = (await c.query("SELECT datos FROM obra.entrada WHERE id = $1 FOR UPDATE", [u.id])).rows[0].datos;
    e.mensajes = [...(e.mensajes || []), { pid, tipo, texto, fecha: new Date().toISOString() }].slice(-60);
    await c.query("UPDATE obra.entrada SET datos = $2, cambiado_en = now() WHERE id = $1", [u.id, JSON.stringify(e)]);
    await avisar(c, "entrada", u.id);
    return e;
  });
  res.json(datos);
});

/** Publicar el resumen de un cliente (lo hace el equipo). */
rutasPortal.put("/:uid", soloEquipo, async (req, res) => {
  if (!puede(req.usuario, "portal")) throw noPermitido();
  const { uid } = req.params, d = req.body.datos; // prettier-ignore
  if (!Array.isArray(d?.proyectos)) throw invalido("El resumen no es válido.");
  await transaccion(async c => {
    if (!(await c.query("SELECT 1 FROM acceso.usuarios WHERE id = $1 AND tipo = 'CLIENTE'", [uid])).rowCount)
      throw noExiste("Esa cuenta de cliente no existe.");
    const suyos = new Set((await c.query("SELECT id FROM obra.proyectos WHERE cliente_uid = $1", [uid])).rows.map(r => r.id));
    if (d.proyectos.some(p => !suyos.has(p.id))) throw invalido("El resumen incluye un proyecto que no es de ese cliente.");
    await c.query(
      "INSERT INTO obra.portal (usuario_id, datos) VALUES ($1, $2) ON CONFLICT (usuario_id) DO UPDATE SET datos = excluded.datos, publicado_en = now()",
      [uid, JSON.stringify(d)]
    );
    await avisar(c, "portal", uid);
  });
  res.json({ ok: true });
});
