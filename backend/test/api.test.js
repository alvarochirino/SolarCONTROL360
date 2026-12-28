/**
 * Pruebas de la API contra PostgreSQL. Usan una base aparte y la BORRAN al empezar:
 *   BASE_PRUEBAS=postgres://sc360:sc360@localhost:5432/sc360_pruebas npm test
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const url = process.env.BASE_PRUEBAS;
if (!url || !/prueba/.test(url)) {
  console.log("Pruebas de la API omitidas: definir BASE_PRUEBAS con una base cuyo nombre incluya «prueba».");
  process.exit(0);
}
Object.assign(process.env, {
  DATABASE_URL: url,
  ADMIN_CORREO: "admin@p.bo",
  ADMIN_CLAVE: "administrador-1",
  CARGAR_DEMO: "si",
  DEMO_CLAVE: "demostracion-1",
  ANTHROPIC_API_KEY: "",
});

const { pool } = await import("../src/bd/conexion.js");
const { crearApp } = await import("../src/app.js");
const { migrar } = await import("../src/bd/migrar.js");
const { sembrar } = await import("../src/bd/sembrar.js");
let base, servidor;
const S = {};

async function pedir(quien, metodo, ruta, cuerpo, extra = {}) {
  const r = await fetch(base + ruta, {
    method: metodo,
    headers: {
      "x-sc360": "1",
      cookie: S[quien] || "",
      ...(cuerpo && !extra.binario ? { "content-type": "application/json" } : {}),
      ...extra.headers,
    },
    body: extra.binario ? cuerpo : cuerpo && JSON.stringify(cuerpo),
  });
  const t = await r.text();
  let d = t;
  try {
    d = JSON.parse(t);
  } catch {}
  return { estado: r.status, d, r };
}
async function entrar(quien, correo, clave) {
  const { estado, r } = await pedir(null, "POST", "/sesion", { correo, clave });
  assert.equal(estado, 200, correo);
  S[quien] = r.headers.get("set-cookie").split(";")[0];
}
const leer = async (col, id, q = "admin") => (await pedir(q, "GET", `/registros/${col}/${encodeURIComponent(id)}`)).d;
const poner = (q, col, d) => pedir(q, "PUT", `/registros/${col}/${encodeURIComponent(d.id)}`, { datos: d });
const todos = async (col, q = "admin") => (await pedir(q, "GET", "/registros/" + col)).d.registros;
let P1, NUEVO;

before(async () => {
  await pool.query(
    "DROP SCHEMA IF EXISTS obra CASCADE; DROP SCHEMA IF EXISTS acceso CASCADE; DROP TABLE IF EXISTS public.migraciones"
  );
  await migrar();
  await sembrar();
  servidor = crearApp().listen(0);
  await new Promise(r => servidor.on("listening", r));
  base = `http://localhost:${servidor.address().port}/api`;
  await entrar("admin", "admin@p.bo", "administrador-1");
  for (const r of ["director", "supervisor", "tecnico", "seguridad", "almacen", "administracion", "consulta", "cliente"])
    await entrar(r, r + "@demo.sc360", "demostracion-1");
  P1 = (await todos("proyectos")).find(p => p.codigo === "SC-DEMO-001");
  NUEVO = {
    id: "Pprueba1",
    codigo: "SC-2026-900",
    cliente: "Prueba",
    direccion: "Calle",
    tipo: "On-grid",
    bateria_kwh: 0,
    cuadrilla: ["PER-MY07CLQT4K7"],
  };
  assert.equal((await poner("administracion", "proyectos", NUEVO)).estado, 200);
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await pool.end();
});

test("sin sesión no se lee nada, salvo las noticias", async () => {
  assert.equal((await pedir(null, "GET", "/registros/proyectos")).estado, 401);
  assert.equal((await pedir(null, "GET", "/noticias")).estado, 200);
  assert.equal((await pedir(null, "POST", "/sesion", { correo: "admin@p.bo", clave: "otra" })).estado, 401);
});

test("un pedido que no viene de la aplicación se rechaza", async () => {
  const r = await fetch(base + "/registros/proyectos/x", {
    method: "PUT",
    headers: { cookie: S.admin, "content-type": "application/json" },
    body: "{}",
  });
  assert.equal(r.status, 403);
});

test("se cargan los datos del prototipo", async () => {
  for (const [c, n] of Object.entries({
    hitos: 147,
    movimientos: 179,
    fotos: 87,
    actas: 33,
    gastos: 9,
    equipos: 48,
    personal: 8,
  }))
    assert.equal((await todos(c)).length, n, c);
});

test("cada perfil escribe sólo lo suyo", async () => {
  const casos = [
    ["consulta", "observaciones", false], ["tecnico", "observaciones", true], ["tecnico", "computos", false], ["director", "computos", true],
    ["almacen", "herramientas", true], ["almacen", "incidentes", false], ["seguridad", "incidentes", true], ["administracion", "personal", false], ["supervisor", "personal", true],
  ]; // prettier-ignore
  for (const [q, col, ok] of casos) {
    const r = await poner(q, col, { id: `T-${q}-${col}`, proyectoId: NUEVO.id, nombre: "x", texto: "x" });
    assert.equal(r.estado, ok ? 200 : 403, `${q} → ${col}: ${JSON.stringify(r.d).slice(0, 120)}`);
  }
});

test("el autor lo pone el servidor", async () => {
  const r = await poner("tecnico", "observaciones", { id: "T-autor", proyectoId: NUEVO.id, texto: "x", creadoPor: "otro" });
  assert.equal(r.d.creadoPor, "u_demo_tecnico");
});

test("los precios y márgenes sólo llegan a quien calcula o cotiza", async () => {
  assert.ok((await todos("config", "administracion")).some(c => c.id === "comercial"));
  assert.ok(!(await todos("config", "almacen")).some(c => c.id === "comercial"));
  assert.equal((await pedir("almacen", "GET", "/registros/config/comercial")).estado, 404);
});

test("un hito no se inicia ni se valida saltando sus condiciones", async () => {
  const h = {
    id: NUEVO.id + "-H02",
    proyectoId: NUEVO.id,
    n: 2,
    estado: "INICIADO",
    pct: 10,
    actualizadoEn: new Date().toISOString(),
  };
  const r = await poner("supervisor", "hitos", h);
  assert.equal(r.estado, 422);
  assert.match(r.d.mensaje, /hito 1/);
  const h1 = { ...h, id: NUEVO.id + "-H01", n: 1 };
  assert.equal((await poner("tecnico", "hitos", h1)).estado, 200);
  assert.equal((await poner("tecnico", "hitos", { ...h1, estado: "CONCLUIDO", pct: 100 })).estado, 200);
  assert.equal((await poner("tecnico", "hitos", { ...h1, estado: "VALIDADO", pct: 100 })).estado, 403);
  assert.match((await poner("supervisor", "hitos", { ...h1, estado: "VALIDADO", pct: 100 })).d.mensaje, /no están validados/);
});

test("un cómputo aprobado queda congelado", async () => {
  const c = await leer("computos", P1.id);
  assert.equal((await poner("director", "computos", { ...c, ajustes: { "EQ-01": { cant: 99 } } })).estado, 422);
});

test("el diseño y el techo los valida la dirección técnica", async () => {
  assert.equal(
    (await poner("supervisor", "computos", { id: NUEVO.id, proyectoId: NUEVO.id, diseno: { nombre: "x", registro: "1" } }))
      .estado,
    403
  );
  const i = await leer("inspecciones", P1.id);
  assert.equal(
    (
      await poner("tecnico", "inspecciones", {
        ...i,
        techo: { ...i.techo, validacion: { nombre: "x", registro: "1", sustento: "s", doc: "d" } },
      })
    ).estado,
    403
  );
});

test("los movimientos de almacén no se editan", async () => {
  const m = { id: "T-MOV", cod: "EQ-01", cant: 3, destino: "", motivo: "Prueba" };
  assert.equal((await poner("almacen", "movimientos", m)).estado, 200);
  assert.equal((await poner("almacen", "movimientos", { ...m, cant: 30 })).estado, 422);
  assert.equal((await poner("almacen", "movimientos", m)).estado, 200, "repetir el mismo envío no falla");
});

test("una compra avanza de a un paso y por el perfil que corresponde", async () => {
  const c = { id: "T-CMP", proyectoId: NUEVO.id, codigo: "C1", paso: 1, items: [], historial: [] };
  assert.equal((await poner("supervisor", "compras", c)).estado, 200);
  assert.equal((await poner("supervisor", "compras", { ...c, paso: 2 })).estado, 403);
  assert.equal((await poner("director", "compras", { ...c, paso: 5, oc: "1" })).estado, 422);
  assert.equal((await poner("director", "compras", { ...c, paso: 2 })).estado, 200);
});

test("quien registra un gasto no lo paga, y el monto y el comprobante se comprueban", async () => {
  await poner("admin", "config", { id: "general", compraDirecta: 500 });
  const g = {
    id: "T-GAS",
    proyectoId: NUEVO.id,
    codigo: "G1",
    tipo: "COMPRA",
    estado: "ENVIADO",
    total: 100,
    items: [],
    historial: [],
  };
  assert.equal((await poner("tecnico", "gastos", g)).estado, 200);
  const pago = { id: "PAG1", metodo: "QR", trans: "OP-1", monto: 100, fecha: "2026-12-28" };
  assert.equal((await poner("tecnico", "gastos", { ...g, estado: "PAGADO", pago })).estado, 403);
  assert.equal((await poner("administracion", "gastos", { ...g, estado: "PAGADO", pago: { ...pago, monto: 90 } })).estado, 422);
  assert.equal((await poner("administracion", "gastos", { ...g, estado: "PAGADO", pago })).estado, 200);
  assert.equal((await poner("tecnico", "gastos", { ...g, estado: "PAGADO", pago, total: 500 })).estado, 422);
  assert.equal((await poner("tecnico", "gastos", { ...g, estado: "CONFIRMADO", pago })).estado, 200);
  const g2 = { ...g, id: "T-GAS2", codigo: "G2" };
  await poner("tecnico", "gastos", g2);
  assert.match(
    (await poner("administracion", "gastos", { ...g2, estado: "PAGADO", pago: { ...pago, id: "PAG2", trans: "op 1" } })).d
      .mensaje,
    /ya se usó/
  );
});

test("un expediente cerrado no admite registros y sólo un administrador lo reabre", async () => {
  const p = (await todos("proyectos")).find(x => x.cerrado);
  assert.equal((await poner("supervisor", "observaciones", { id: "T-C", proyectoId: p.id, texto: "x" })).estado, 422);
  assert.equal((await poner("director", "proyectos", { ...p, cerrado: null })).estado, 403);
});

test("un acta emitida no cambia su contenido y sus firmas no se reemplazan", async () => {
  const a =
    (await todos("actas")).find(x => x.firmas?.cliente && x.proyectoId === P1.id) ||
    (await todos("actas")).find(x => x.firmas?.cliente);
  const abierto = await leer("proyectos", a.proyectoId);
  if (abierto.cerrado) return;
  assert.equal((await poner("supervisor", "actas", { ...a, titulo: "Otro" })).estado, 422);
  assert.equal((await poner("supervisor", "actas", { ...a, firmas: { ...a.firmas, cliente: "x" } })).estado, 422);
});

test("un usuario con proyectos asignados no ve los demás", async () => {
  const { d } = await pedir("admin", "POST", "/usuarios", {
    tipo: "EQUIPO",
    nombre: "Limitado",
    correo: "lim@p.bo",
    clave: "temporal-123",
    rol: "TECNICO",
    proyectos: [NUEVO.id],
  });
  assert.ok(d.id);
  await entrar("lim", "lim@p.bo", "temporal-123");
  assert.equal((await pedir("lim", "GET", "/registros/proyectos")).d.codigo, "debe_cambiar");
  assert.equal((await pedir("lim", "PUT", "/sesion/clave", { actual: "temporal-123", nueva: "definitiva-1" })).estado, 200);
  assert.deepEqual(
    (await todos("proyectos", "lim")).map(p => p.id),
    [NUEVO.id]
  );
  assert.equal(
    (await todos("gastos", "lim")).every(g => g.proyectoId === NUEVO.id),
    true
  );
  assert.equal((await poner("lim", "observaciones", { id: "T-L", proyectoId: P1.id, texto: "x" })).estado, 403);
  const foto = (await todos("fotos")).find(f => f.proyectoId === P1.id && f.assetId);
  assert.equal((await pedir("lim", "GET", "/archivos/" + foto.assetId)).estado, 404);
});

test("el cliente ve sólo su portal", async () => {
  assert.equal((await pedir("cliente", "GET", "/registros/proyectos")).estado, 403);
  const { portal } = (await pedir("cliente", "GET", "/portal/mio")).d;
  assert.deepEqual(
    portal.proyectos.map(p => p.codigo),
    ["SC-DEMO-001"]
  );
  assert.doesNotMatch(JSON.stringify(portal), /precio|costo|margen/i);
  const publicadas = new Set(portal.proyectos[0].fotos.flatMap(f => [f.a, f.t]));
  for (const f of publicadas) assert.equal((await pedir("cliente", "GET", "/archivos/" + f)).estado, 200);
  const otra = (await todos("fotos")).find(f => f.assetId && !publicadas.has(f.assetId));
  assert.equal((await pedir("cliente", "GET", "/archivos/" + otra.assetId)).estado, 404);
  assert.equal(
    (await pedir("cliente", "POST", "/portal/mensajes", { pid: NUEVO.id, tipo: "OBSERVACION", texto: "x" })).estado,
    403
  );
  assert.equal(
    (await pedir("cliente", "POST", "/portal/mensajes", { pid: P1.id, tipo: "OBSERVACION", texto: "Una consulta" })).estado,
    200
  );
  assert.ok((await todos("entrada")).some(e => e.mensajes.some(m => m.texto === "Una consulta")));
});

test("las cuentas y las identificaciones son del propietario", async () => {
  assert.equal((await pedir("director", "GET", "/usuarios")).estado, 403);
  assert.equal((await pedir("director", "GET", "/identidades/C-" + P1.id)).estado, 404);
  assert.equal((await pedir("admin", "GET", "/identidades/C-" + P1.id)).d.ci, "DEMO-C1");
  assert.equal(
    (await pedir("supervisor", "PUT", "/registros/staff/u_demo_supervisor", { datos: { id: "u_demo_supervisor", rol: "ADMIN" } }))
      .estado,
    403
  );
});

test("los archivos se revisan por contenido", async () => {
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100)]);
  const r = await pedir("tecnico", "POST", "/archivos", jpg, { binario: true, headers: { "content-type": "image/jpeg" } });
  assert.equal(r.estado, 201);
  assert.equal((await pedir("supervisor", "GET", "/archivos/" + r.d.id)).r.headers.get("content-type"), "image/jpeg");
  assert.equal(
    (
      await pedir("tecnico", "POST", "/archivos", Buffer.from("<script>1</script>"), {
        binario: true,
        headers: { "content-type": "image/jpeg" },
      })
    ).estado,
    422
  );
  assert.equal(
    (await pedir("consulta", "POST", "/archivos", jpg, { binario: true, headers: { "content-type": "image/jpeg" } })).estado,
    403
  );
});

test("la bitácora guarda cada cambio y no se puede alterar", async () => {
  const { registros } = (await pedir("admin", "GET", "/bitacora?limite=500")).d;
  assert.ok(registros.some(r => r.registro_id === "T-GAS" && r.usuario_id === "u_demo_administracion"));
  await assert.rejects(pool.query("DELETE FROM obra.bitacora"), /no se modifica/);
});
