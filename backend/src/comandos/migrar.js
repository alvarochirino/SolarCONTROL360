import { pool } from "../bd/conexion.js";
import { migrar } from "../bd/migrar.js";

console.log((await migrar()) ? "Base al día." : "No había migraciones pendientes.");
await pool.end();
