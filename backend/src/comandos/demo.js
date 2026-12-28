/** npm run bd:demo · vuelve a cargar los datos ficticios si la base no tiene proyectos. */
import { pool } from "../bd/conexion.js";
import { migrar } from "../bd/migrar.js";
import { cargarDemo } from "../bd/sembrar.js";

await migrar();
console.log((await cargarDemo()) ? "Datos ficticios cargados." : "La base ya tiene proyectos: no se cambió nada.");
await pool.end();
