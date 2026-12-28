/** Conexión a PostgreSQL. */
import pg from "pg";
import { entorno } from "../config/entorno.js";

export const pool = new pg.Pool({ connectionString: entorno.baseDeDatos, ssl: entorno.ssl, max: 10 });
pool.on("error", e => console.error("PostgreSQL:", e.message));

export const consulta = (sql, valores) => pool.query(sql, valores);

/** Ejecuta fn(cliente) dentro de una transacción. */
export async function transaccion(fn) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const r = await fn(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
