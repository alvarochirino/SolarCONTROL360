/** Arranque: migra la base, crea lo inicial y atiende pedidos. */
import { crearApp } from "./app.js";
import { pool } from "./bd/conexion.js";
import { migrar } from "./bd/migrar.js";
import { sembrar } from "./bd/sembrar.js";
import { entorno } from "./config/entorno.js";
import { cerrarEventos, escucharCambios } from "./modulos/eventos/rutas.js";

if (!entorno.baseDeDatos) {
  console.error(
    "Falta DATABASE_URL. En la computadora: copiar .env.example como .env. En Railway: agregar PostgreSQL y la variable."
  );
  process.exit(1);
}

await migrar();
await sembrar();
escucharCambios();
const servidor = crearApp().listen(entorno.puerto, e => {
  if (e) {
    console.error("No se pudo abrir el puerto:", e.message);
    process.exit(1);
  }
  console.log(`SOLARCONTROL 360 en el puerto ${entorno.puerto}`);
});

for (const s of ["SIGTERM", "SIGINT"])
  process.on(s, () => {
    cerrarEventos();
    servidor.close(() => pool.end().then(() => process.exit(0)));
    setTimeout(() => process.exit(0), 8000).unref();
  });
