/** Lectura y escritura en las tablas de obra. El nombre de la tabla siempre sale de COLECCIONES. */
import { consulta } from "../../bd/conexion.js";
import { COLECCIONES } from "./colecciones.js";

const CLAVE_AVISO = "sc360_cambios";

export const listar = async (col, proyectos) => {
  const { obra } = COLECCIONES[col];
  const filtro =
    proyectos && obra ? (obra === "id" ? "WHERE id = ANY($1)" : "WHERE proyecto_id IS NULL OR proyecto_id = ANY($1)") : "";
  return (await consulta(`SELECT datos FROM obra.${col} ${filtro}`, filtro ? [proyectos] : [])).rows.map(r => r.datos);
};

export const leer = async (col, id, c = { query: consulta }, bloquear = false) =>
  (await c.query(`SELECT datos FROM obra.${col} WHERE id = $1 ${bloquear ? "FOR UPDATE" : ""}`, [id])).rows[0]?.datos || null;

export const deProyecto = async (col, pid, c) =>
  (await c.query(`SELECT datos FROM obra.${col} WHERE proyecto_id = $1`, [pid])).rows.map(r => r.datos);

export const guardar = (c, col, id, datos, usuario) =>
  c.query(
    `INSERT INTO obra.${col} AS t (id, datos, creado_por, cambiado_por) VALUES ($1, $2, $3, $3)
     ON CONFLICT (id) DO UPDATE SET datos = excluded.datos, cambiado_por = excluded.cambiado_por, cambiado_en = now(), revision = t.revision + 1`,
    [id, JSON.stringify(datos), usuario]
  );

export const borrar = (c, col, id) => c.query(`DELETE FROM obra.${col} WHERE id = $1`, [id]);

export const anotar = (c, { usuario, col, id, proyecto, cambios, motivo }) =>
  c.query(
    "INSERT INTO obra.bitacora (usuario_id, rol, coleccion, registro_id, proyecto_id, cambios, motivo) VALUES ($1, $2, $3, $4, $5, $6, $7)",
    [usuario.id, usuario.rol, col, id, proyecto || null, cambios, String(motivo || "").slice(0, 1000)]
  );

/** Avisa a las pantallas abiertas (llega cuando la transacción se confirma). */
export const avisar = (c, col, id) => c.query("SELECT pg_notify($1, $2)", [CLAVE_AVISO, JSON.stringify({ col, id })]);
export { CLAVE_AVISO };
