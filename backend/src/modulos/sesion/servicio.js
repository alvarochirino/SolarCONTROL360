/** Inicio y cierre de sesión, y quién es la persona conectada. */
import { DATOS } from "@sc360/compartido/datos.js";
import { consulta } from "../../bd/conexion.js";
import { entorno } from "../../config/entorno.js";
import { ErrorApi, invalido } from "../../config/errores.js";
import { cifrar, claveDebil, coincide, huella, nuevoToken } from "./claves.js";

// Se compara contra esto cuando el correo no existe, para que la respuesta tarde lo mismo.
const SEÑUELO = await cifrar(nuevoToken());

export async function entrar(correo, clave, agente) {
  const u = (
    await consulta("SELECT id, clave_hash, activo FROM acceso.usuarios WHERE lower(correo) = lower($1)", [
      String(correo || "").trim(),
    ])
  ).rows[0];
  const bien = await coincide(clave || "", u ? u.clave_hash : SEÑUELO);
  if (!u || !bien || !u.activo) throw new ErrorApi(401, "credenciales", "El correo o la contraseña no coinciden.");
  const token = nuevoToken();
  await consulta(
    "INSERT INTO acceso.sesiones (huella, usuario_id, vence_en, agente) VALUES ($1, $2, now() + $3 * interval '1 day', $4)",
    [huella(token), u.id, entorno.sesionDias, String(agente || "").slice(0, 200)]
  );
  await consulta("UPDATE acceso.usuarios SET ultimo_acceso = now() WHERE id = $1", [u.id]);
  await consulta("DELETE FROM acceso.sesiones WHERE vence_en < now()");
  return token;
}

export const salir = token => consulta("DELETE FROM acceso.sesiones WHERE huella = $1", [huella(token)]);

/** Datos de la persona a partir de su cookie, con el perfil vigente en este momento. */
export async function identificar(token) {
  const u = (
    await consulta(
      `SELECT u.id, u.correo, u.nombre, u.tipo, u.propietario, u.debe_cambiar, s.datos AS perfil
       FROM acceso.sesiones x JOIN acceso.usuarios u ON u.id = x.usuario_id LEFT JOIN obra.staff s ON s.id = u.id
       WHERE x.huella = $1 AND x.vence_en > now() AND u.activo`,
      [huella(token)]
    )
  ).rows[0];
  if (!u) return null;
  const p = u.perfil || {}, elegidos = Array.isArray(p.proyectos) ? p.proyectos : []; // prettier-ignore
  const rol = u.tipo !== "EQUIPO" ? null : u.propietario ? "ADMIN" : DATOS.ROLES[p.rol] ? p.rol : "CONSULTA";
  // Un técnico ve sólo sus obras: las de su perfil y aquellas en cuya cuadrilla está su ficha de personal.
  let proyectos = elegidos.length ? elegidos : null; // null = todos
  if (u.propietario) proyectos = null;
  else if (rol === "TECNICO") {
    const r = await consulta("SELECT id FROM obra.proyectos WHERE id = ANY($1) OR (datos -> 'cuadrilla')::jsonb ? $2", [
      elegidos,
      p.persona || "",
    ]);
    proyectos = r.rows.map(x => x.id);
  }
  return {
    id: u.id,
    correo: u.correo,
    nombre: u.nombre,
    tipo: u.tipo,
    propietario: u.propietario,
    debeCambiar: u.debe_cambiar,
    rol,
    proyectos,
  };
}

export async function cambiarClave(usuario, actual, nueva, token) {
  const { clave_hash } = (await consulta("SELECT clave_hash FROM acceso.usuarios WHERE id = $1", [usuario.id])).rows[0];
  if (!(await coincide(actual || "", clave_hash))) throw invalido("La contraseña actual no coincide.");
  const mal = claveDebil(nueva);
  if (mal) throw invalido(mal);
  if (nueva === actual) throw invalido("La contraseña nueva debe ser distinta.");
  await consulta("UPDATE acceso.usuarios SET clave_hash = $2, debe_cambiar = false WHERE id = $1", [
    usuario.id,
    await cifrar(nueva),
  ]);
  await consulta("DELETE FROM acceso.sesiones WHERE usuario_id = $1 AND huella <> $2", [usuario.id, huella(token)]);
}
