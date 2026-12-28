/** CI o NIT. Sólo los lee el propietario o quien los registró; cada lectura queda en la bitácora. */
import { Router } from "express";
import { consulta } from "../../bd/conexion.js";
import { invalido, noExiste, noPermitido } from "../../config/errores.js";
import { puede, soloPropietario } from "../../middleware/sesion.js";
import { anotar } from "../registros/repositorio.js";

export const rutasIdentidades = Router();
const nota = (req, cambio) =>
  anotar({ query: consulta }, { usuario: req.usuario, col: "identidades", id: req.params.clave, cambios: [cambio] });
const buscar = async clave =>
  (await consulta("SELECT datos, registrado_por FROM obra.identidades WHERE clave = $1", [clave])).rows[0];

rutasIdentidades.get("/:clave", async (req, res) => {
  const f = await buscar(req.params.clave);
  if (!f || (!req.usuario.propietario && f.registrado_por !== req.usuario.id))
    throw noExiste("No hay identificación registrada.");
  await nota(req, "consulta");
  res.json(f.datos);
});

rutasIdentidades.put("/:clave", async (req, res) => {
  const { clave } = req.params, d = req.body.datos || {}; // prettier-ignore
  if (!puede(req.usuario, clave.startsWith("C-") ? "proyectos" : "personal")) throw noPermitido();
  if (!d.ci || String(d.ci).length > 60) throw invalido("La identificación no es válida.");
  const f = await buscar(clave);
  if (f && !req.usuario.propietario && f.registrado_por !== req.usuario.id)
    throw noPermitido("La registró otra persona. Sólo el propietario puede cambiarla.");
  await consulta(
    "INSERT INTO obra.identidades (clave, datos, registrado_por) VALUES ($1, $2, $3) ON CONFLICT (clave) DO UPDATE SET datos = excluded.datos, registrado_por = excluded.registrado_por, registrado_en = now()",
    [clave, JSON.stringify({ ...d, por: req.usuario.id }), req.usuario.id]
  );
  await nota(req, "registro");
  res.json({ ok: true });
});

rutasIdentidades.delete("/:clave", soloPropietario, async (req, res) => {
  await consulta("DELETE FROM obra.identidades WHERE clave = $1", [req.params.clave]);
  await nota(req, "baja");
  res.json({ ok: true });
});
