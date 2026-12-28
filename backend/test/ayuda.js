/** Servidor y base propios para cada archivo de pruebas: node --test los corre a la vez. */
import assert from "node:assert/strict";
import { after, before } from "node:test";

const S = {};
let base;

export async function pedir(quien, metodo, ruta, cuerpo, headers = {}) {
  const r = await fetch(base + ruta, {
    method: metodo,
    headers: { "x-sc360": "1", cookie: S[quien] || "", "content-type": "application/json", ...headers },
    body: Buffer.isBuffer(cuerpo) ? cuerpo : cuerpo && JSON.stringify(cuerpo),
  });
  return { estado: r.status, d: await r.json(), r };
}

/** Prepara la base «…_nombre» con los datos de demostración y una sesión por perfil. Devuelve false si no hay base. */
export function iniciar(nombre) {
  const raiz = process.env.BASE_PRUEBAS;
  if (!raiz || !/prueba/.test(raiz)) {
    console.log("Pruebas omitidas: definir BASE_PRUEBAS con una base cuyo nombre incluya «prueba».");
    return false;
  }
  const url = raiz.replace(/(\/[^/?]*)(\?|$)/, `$1_${nombre}$2`),
    bd = new URL(url).pathname.slice(1);
  Object.assign(process.env, {
    DATABASE_URL: url,
    ADMIN_CORREO: "admin@p.bo",
    ADMIN_CLAVE: "administrador-1",
    CARGAR_DEMO: "si",
    DEMO_CLAVE: "demostracion-1",
    ANTHROPIC_API_KEY: "",
  });
  let adm, pool, servidor;
  before(async () => {
    const { default: pg } = await import("pg");
    adm = new pg.Client({ connectionString: raiz });
    await adm.connect();
    await adm.query(`DROP DATABASE IF EXISTS "${bd}" WITH (FORCE)`);
    await adm.query(`CREATE DATABASE "${bd}"`);
    ({ pool } = await import("../src/bd/conexion.js"));
    await (await import("../src/bd/migrar.js")).migrar();
    await (await import("../src/bd/sembrar.js")).sembrar();
    const avisos = await import("../src/modulos/avisos/servicio.js");
    avisos.fijarEnvio(async l => (enviados.push(...l), l.map(() => ({ status: "ok" }))));
    servidor = (await import("../src/app.js")).crearApp().listen(0);
    await new Promise(r => servidor.on("listening", r));
    base = `http://localhost:${servidor.address().port}/api`;
    const entrar = async (q, correo, clave) => {
      const { estado, r } = await pedir(null, "POST", "/sesion", { correo, clave });
      assert.equal(estado, 200, correo);
      S[q] = r.headers.get("set-cookie").split(";")[0];
    };
    await entrar("admin", "admin@p.bo", "administrador-1");
    for (const r of ["director", "supervisor", "tecnico", "seguridad", "almacen", "administracion"])
      await entrar(r, r + "@demo.sc360", "demostracion-1");
  });
  after(async () => {
    servidor?.closeAllConnections();
    servidor?.close();
    await pool?.end();
    await adm.query(`DROP DATABASE IF EXISTS "${bd}" WITH (FORCE)`);
    await adm.end();
  });
  return true;
}
/** Avisos al teléfono que se habrían enviado. */
export const enviados = [];
