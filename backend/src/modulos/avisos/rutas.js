import { Router } from "express";
import { consulta } from "../../bd/conexion.js";
import { invalido } from "../../config/errores.js";

export const rutasDispositivos = Router();
const TOKEN = /^Expo(nent)?PushToken\[[\w-]{10,80}\]$/;

/** Un teléfono recibe los avisos de la última persona que entró en él. */
rutasDispositivos.put("/", async (req, res) => {
  if (!TOKEN.test(req.body?.token || "")) throw invalido("El dispositivo no es válido.");
  await consulta(
    `INSERT INTO acceso.dispositivos (token, usuario_id) VALUES ($1, $2)
     ON CONFLICT (token) DO UPDATE SET usuario_id = excluded.usuario_id, visto_en = now()`,
    [req.body.token, req.usuario.id]
  );
  res.json({ ok: true });
});
rutasDispositivos.delete("/", async (req, res) => {
  await consulta("DELETE FROM acceso.dispositivos WHERE token = $1 AND usuario_id = $2", [
    String(req.body?.token || ""),
    req.usuario.id,
  ]);
  res.json({ ok: true });
});
