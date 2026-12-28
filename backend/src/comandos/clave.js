/** npm run usuario:clave -- correo@empresa.com · asigna una contraseña temporal si alguien (o el administrador) la perdió. */
import { randomBytes } from "node:crypto";
import { consulta, pool } from "../bd/conexion.js";
import { cifrar } from "../modulos/sesion/claves.js";

const correo = process.argv[2];
if (!correo) console.error("Uso: npm run usuario:clave -- correo@empresa.com");
else {
  const clave = randomBytes(9).toString("base64url");
  const r = await consulta(
    "UPDATE acceso.usuarios SET clave_hash = $2, debe_cambiar = true, activo = true WHERE lower(correo) = lower($1) RETURNING id",
    [correo, await cifrar(clave)]
  );
  if (r.rowCount) {
    await consulta("DELETE FROM acceso.sesiones WHERE usuario_id = $1", [r.rows[0].id]);
    console.log(`Contraseña temporal de ${correo}: ${clave}\nAl entrar se pedirá cambiarla.`);
  } else console.error("No existe esa cuenta.");
}
await pool.end();
