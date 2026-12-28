import { Router } from "express";
import { consulta } from "../../bd/conexion.js";
import { soloPropietario } from "../../middleware/sesion.js";

export const rutasBitacora = Router();
rutasBitacora.get("/", soloPropietario, async (req, res) => {
  const n = Math.min(Number(req.query.limite) || 100, 1000);
  const r = await consulta(
    "SELECT fecha, usuario_id, rol, coleccion, registro_id, proyecto_id, cambios, motivo FROM obra.bitacora ORDER BY fecha DESC, id DESC LIMIT $1",
    [n]
  );
  res.json({ registros: r.rows });
});
