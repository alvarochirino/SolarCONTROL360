/** Cuentas de acceso. El perfil de cada una (rol, ficha y proyectos) se guarda en la colección staff. */
import { randomBytes } from "node:crypto";
import { Router } from "express";
import { DATOS } from "@sc360/compartido/datos.js";
import { consulta, transaccion } from "../../bd/conexion.js";
import { invalido, noExiste, noPermitido } from "../../config/errores.js";
import { puede, soloPropietario } from "../../middleware/sesion.js";
import { avisarCambio } from "../avisos/servicio.js";
import * as repo from "../registros/repositorio.js";
import { cifrar, claveDebil } from "../sesion/claves.js";

export const rutasUsuarios = Router();
const CAMPOS = "id, correo, nombre, tipo, propietario, activo, demo, ultimo_acceso";

/** Nombres para mostrar quién hizo cada registro. */
rutasUsuarios.get("/nombres", async (req, res) => {
  const ids = String(req.query.ids || "").split(",").slice(0, 200); // prettier-ignore
  const r = await consulta("SELECT id, nombre FROM acceso.usuarios WHERE id = ANY($1)", [ids]);
  res.json(Object.fromEntries(r.rows.map(u => [u.id, u.nombre])));
});

/** Clientes con cuenta, para vincular su portal. */
rutasUsuarios.get("/clientes", async (req, res) => {
  if (!puede(req.usuario, "portal")) throw noPermitido();
  res.json({
    clientes: (await consulta("SELECT id, nombre, correo FROM acceso.usuarios WHERE tipo = 'CLIENTE' AND activo ORDER BY nombre"))
      .rows,
  });
});

rutasUsuarios.use(soloPropietario);

rutasUsuarios.get("/", async (_req, res) =>
  res.json({ usuarios: (await consulta(`SELECT ${CAMPOS} FROM acceso.usuarios ORDER BY tipo DESC, nombre`)).rows })
);

const revisar = (d, nuevo) => {
  if (!String(d.nombre || "").trim()) throw invalido("Falta el nombre.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo || "")) throw invalido("El correo no es válido.");
  if (nuevo && !["EQUIPO", "CLIENTE"].includes(d.tipo)) throw invalido("Falta el tipo de cuenta.");
  if (nuevo || d.clave) {
    const mal = claveDebil(d.clave);
    if (mal) throw invalido(mal);
  }
};

async function guardarPerfil(c, id, d, usuario) {
  if (!DATOS.ROLES[d.rol]) throw invalido("Elija un perfil.");
  const antes = await repo.leer("staff", id, c, true), ahora = new Date().toISOString(); // prettier-ignore
  const ficha = {
    ...(antes || {}),
    id,
    rol: d.rol,
    persona: d.persona || "",
    proyectos: Array.isArray(d.proyectos) ? d.proyectos : [],
    creadoEn: antes?.creadoEn || ahora,
    creadoPor: antes?.creadoPor || usuario.id,
    actualizadoEn: ahora,
    actualizadoPor: usuario.id,
  };
  await repo.guardar(c, "staff", id, ficha, usuario.id);
  await repo.anotar(c, { usuario, col: "staff", id, cambios: ["rol", "persona", "proyectos"], motivo: "Perfil " + d.rol });
  await repo.avisar(c, "staff", id);
  return { col: "staff", antes, ahora: ficha };
}

const repetido = e => {
  throw e.code === "23505" ? invalido("Ya existe una cuenta con ese correo.") : e;
};

rutasUsuarios.post("/", async (req, res) => {
  const d = req.body;
  revisar(d, true);
  const id = "u_" + randomBytes(9).toString("base64url").replace(/-/g, "x"), clave = await cifrar(d.clave); // prettier-ignore
  await transaccion(async c => {
    await c.query(
      "INSERT INTO acceso.usuarios (id, correo, nombre, clave_hash, tipo, debe_cambiar) VALUES ($1, $2, $3, $4, $5, true)",
      [id, d.correo.trim(), d.nombre.trim(), clave, d.tipo]
    );
    if (d.tipo === "EQUIPO") await guardarPerfil(c, id, d, req.usuario);
  }).catch(repetido);
  res.status(201).json({ id });
});

/** Al quitar la demostración se van también los usuarios de prueba (y con ellos su portal). */
rutasUsuarios.delete("/demo", async (_req, res) => {
  await consulta("DELETE FROM acceso.usuarios WHERE demo AND NOT propietario");
  res.json({ ok: true });
});

rutasUsuarios.put("/:id", async (req, res) => {
  const d = req.body, { id } = req.params; // prettier-ignore
  revisar(d, false);
  const clave = d.clave ? await cifrar(d.clave) : null;
  const h = await transaccion(async c => {
    const u = (await c.query("SELECT * FROM acceso.usuarios WHERE id = $1 FOR UPDATE", [id])).rows[0];
    if (!u) throw noExiste("Esa cuenta no existe.");
    const activo = d.activo !== false;
    if (u.propietario && !activo) throw invalido("La cuenta del propietario no se desactiva.");
    await c.query(
      "UPDATE acceso.usuarios SET correo = $2, nombre = $3, activo = $4, clave_hash = coalesce($5, clave_hash), debe_cambiar = debe_cambiar OR $6 WHERE id = $1",
      [id, d.correo.trim(), d.nombre.trim(), activo, clave, !!clave && id !== req.usuario.id]
    );
    if (!activo || clave) await c.query("DELETE FROM acceso.sesiones WHERE usuario_id = $1 AND $1 <> $2", [id, req.usuario.id]);
    return u.tipo === "EQUIPO" && !u.propietario ? guardarPerfil(c, id, d, req.usuario) : null;
  }).catch(repetido);
  if (h) avisarCambio(h, req.usuario.id);
  res.json({ ok: true });
});
