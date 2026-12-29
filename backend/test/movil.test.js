/** Lo que usa la app del técnico: obras asignadas, recepción, pedidos, compras con autorización y avisos. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { enviados, iniciar, pedir } from "./ayuda.js";

if (!iniciar("movil")) process.exit(0);
const JUAN = "PER-MY07CLQT4K7"; // ficha del técnico de demostración
const TEL = "ExponentPushToken[abcdefghij0123456789]";
const poner = (q, col, d) => pedir(q, "PUT", `/registros/${col}/${encodeURIComponent(d.id)}`, { datos: d });
const bien = async (q, col, d) => {
  const r = await poner(q, col, d);
  assert.equal(r.estado, 200, JSON.stringify(r.d));
  return r.d;
};
const falla = async (p, motivo) => {
  const r = await p;
  assert.ok([403, 404, 422].includes(r.estado), `debía rechazarse: ${r.estado}`);
  if (motivo) assert.match(r.d.mensaje, motivo);
};
const todos = async (col, q = "admin") => (await pedir(q, "GET", "/registros/" + col)).d.registros;
const existencia = async (cod, destino) =>
  (await todos("movimientos")).filter(m => m.cod === cod && m.destino === destino).reduce((a, m) => a + m.cant, 0);
const obra = (id, cuadrilla = [JUAN]) =>
  bien("administracion", "proyectos", { id, codigo: "SC-M-" + id, cliente: "Reservado", cuadrilla });
async function orden(pid, id) {
  let c = {
    id, proyectoId: pid, codigo: "OC-" + id, paso: 1,
    items: [{ cod: "EQ-01", desc: "Panel", u: "u", cant: 10, precio: 700, ok: 0, mal: 0 }, { cod: "DC-01", desc: "Cable", u: "m", cant: 50, precio: 5, ok: 0, mal: 0 }],
  }; // prettier-ignore
  await bien("supervisor", "compras", c);
  for (const [p, q] of [
    [2, "director"],
    [3, "administracion"],
    [4, "administracion"],
    [5, "administracion"],
  ])
    // prettier-ignore
    await bien(q, "compras", (c = { ...c, paso: p, ...(p === 5 ? { oc: "1", proveedor: "Solar SA" } : {}) }));
  return c;
}
const recepcion = x => ({
  id: "REC-1", proveedor: "Solar SA", factura: "F-1", fecha: "2026-12-28", hora: "09:00", responsable: "Juan",
  resultado: "Aceptación parcial", obs: "Falta una parte", ...x,
}); // prettier-ignore
const recibir = (compraId, r, q = "tecnico") => pedir(q, "POST", "/operaciones/recepcion", { compraId, recepcion: r });
const gasto = (datos, q = "tecnico") => pedir(q, "POST", "/operaciones/gasto", { datos });
const espera = () => new Promise(r => setTimeout(r, 150));

test("la app entra con un token, sin cookies, y salir lo anula", async () => {
  const r = await pedir(
    null,
    "POST",
    "/sesion",
    { correo: "tecnico@demo.sc360", clave: "demostracion-1" },
    { "x-sc360-app": "movil" }
  );
  assert.equal(r.r.headers.get("set-cookie"), null);
  const h = { authorization: "Bearer " + r.d.token };
  const d = await pedir(null, "GET", "/movil/datos", null, h);
  assert.equal(d.estado, 200);
  assert.equal(d.d.usuario.rol, "TECNICO");
  await pedir(null, "DELETE", "/sesion", null, h);
  assert.equal((await pedir(null, "GET", "/movil/datos", null, h)).estado, 401);
});

test("el técnico ve sólo las obras de su cuadrilla o de su perfil", async () => {
  await obra("Pajena", []);
  const ve = async () => (await todos("proyectos", "tecnico")).map(p => p.id);
  assert.ok(!(await ve()).includes("Pajena"));
  await falla(poner("tecnico", "observaciones", { id: "O1", proyectoId: "Pajena", texto: "x" }));
  await bien("administracion", "proyectos", { id: "Pajena", codigo: "SC-M-Pajena", cliente: "Reservado", cuadrilla: [JUAN] });
  assert.ok((await ve()).includes("Pajena"));
  assert.ok((await todos("proyectos", "supervisor")).length > (await ve()).length - 1);
});

test("la app no recibe precios de proveedor ni gastos de otras personas", async () => {
  await obra("Pdatos");
  await orden("Pdatos", "CMP-datos");
  await bien("supervisor", "gastos", { id: "GAS-sup", proyectoId: "Pdatos", codigo: "GS", tipo: "COMPRA", estado: "ENVIADO", total: 77, proveedor: "Secreto", doc: "9", items: [{ cod: "EQ-01", desc: "Panel", cant: 1, precio: 77, u: "u" }] }); // prettier-ignore
  await bien("supervisor", "fotos", { id: "FOT-sup", proyectoId: "Pdatos", ref: "GAS-sup", cat: "RESPALDOS" });
  const { d } = await pedir("tecnico", "GET", "/movil/datos");
  assert.ok(d.compras.some(c => c.id === "CMP-datos"));
  assert.doesNotMatch(JSON.stringify(d.compras), /precio|cotizaciones/);
  assert.ok(!d.gastos.some(g => g.id === "GAS-sup"));
  const g = (await todos("gastos", "tecnico")).find(x => x.id === "GAS-sup");
  assert.ok(g.ajeno && g.total === undefined && g.items[0].precio === undefined);
  assert.ok(!(await todos("fotos", "tecnico")).some(f => f.id === "FOT-sup"));
  await falla(poner("tecnico", "gastos", { ...g, estado: "ANULADO" }), /otra persona/);
});

test("dos recepciones de la misma orden no se pisan ni duplican existencias", async () => {
  await obra("Prec");
  await orden("Prec", "CMP-rec");
  const a = recepcion({
    items: [
      { i: 0, ok: 6, series: ["S-1", "S-2"], marca: "M", modelo: "X" },
      { i: 1, ok: 50 },
    ],
  });
  const b = recepcion({ id: "REC-2", factura: "F-2", items: [{ i: 0, ok: 6 }] });
  const r = await Promise.all([recibir("CMP-rec", a), recibir("CMP-rec", b, "almacen")]);
  assert.deepEqual(r.map(x => x.estado).sort(), [200, 422]);
  const gana = r[0].estado === 200 ? a : b;
  assert.equal((await recibir("CMP-rec", gana)).estado, 200, "repetir el envío no falla");
  assert.equal(await existencia("EQ-01", "Prec"), 6);
  const resto = recepcion({ id: "REC-3", factura: "F-3", resultado: "Aceptación total", obs: "", items: [{ i: 0, ok: 4 }, ...(gana === b ? [{ i: 1, ok: 50 }] : [])] }); // prettier-ignore
  const fin = await recibir("CMP-rec", resto);
  assert.equal(fin.d.compra.paso, 7);
  assert.equal(await existencia("EQ-01", "Prec"), 10);
  assert.equal(await existencia("DC-01", "Prec"), 50);
});

test("si una serie ya existe no se guarda nada de la recepción", async () => {
  await obra("Pser");
  await orden("Pser", "CMP-ser");
  await bien("tecnico", "equipos", { id: "EQP-x", proyectoId: "Pser", serie: "REPETIDA", tipo: "Panel solar" });
  await falla(recibir("CMP-ser", recepcion({ id: "REC-s", factura: "F-S", items: [{ i: 0, ok: 5, series: ["NUEVA", "repetida"] }] })), /ya está registrada/); // prettier-ignore
  assert.equal(await existencia("EQ-01", "Pser"), 0);
  assert.equal((await todos("compras")).find(c => c.id === "CMP-ser").paso, 5);
  assert.ok(!(await todos("equipos")).some(e => e.serie === "NUEVA"));
});

test("un técnico compra con autorización y dentro del monto", async () => {
  await obra("Pped");
  const g = (id, total, x = {}) => ({ id, proyectoId: "Pped", codigo: id, tipo: "COMPRA", estado: "ENVIADO", destino: "OBRA", total, proveedor: "Ferretería", doc: id, tipoDoc: "Factura", items: [{ cod: "CO-01", desc: "x", cant: 2, u: "u" }], ...x }); // prettier-ignore
  await falla(gasto(g("GAS-a", 50)), /necesitan autorización/);
  await bien("admin", "config", { id: "general", compraDirecta: 60 });
  assert.equal((await gasto(g("GAS-a", 50))).estado, 200);
  assert.equal(await existencia("CO-01", "Pped"), 2);
  await falla(gasto(g("GAS-b", 200)), /más de Bs 60/);

  const p = { id: "PED-1", proyectoId: "Pped", codigo: "P1", estado: "PENDIENTE", motivo: "Se acabó", items: [{ desc: "Cinta", cant: 3, u: "u" }] }; // prettier-ignore
  await falla(poner("tecnico", "pedidos", { ...p, estado: "TECNICO", respuesta: { tope: 999 } }));
  await bien("tecnico", "pedidos", p);
  await falla(poner("tecnico", "pedidos", { ...p, estado: "TECNICO", respuesta: { tope: 999 } }), /supervisor/);
  await falla(gasto(g("GAS-b", 200, { pedidoId: "PED-1" })), /no autoriza/);
  await falla(poner("supervisor", "pedidos", { ...p, estado: "TECNICO", respuesta: {} }), /monto máximo/);
  const ok = await bien("supervisor", "pedidos", { ...p, estado: "TECNICO", respuesta: { tope: 300 } });
  await falla(poner("tecnico", "pedidos", { ...ok, respuesta: { tope: 900 } }));
  assert.equal((await gasto(g("GAS-b", 200, { pedidoId: "PED-1" }))).estado, 200);
  await falla(gasto(g("GAS-c", 150, { pedidoId: "PED-1" })), /quedan Bs 100/);
  await falla(gasto(g("GAS-d", 20, { doc: "gas-A", proveedor: "FERRETERIA" })), /recibo ya se registró/);

  // Corregir y anular dejan las existencias como corresponde, también si se repite el envío.
  const c = g("GAS-b", 200, { pedidoId: "PED-1", items: [{ cod: "CO-01", desc: "x", cant: 5, u: "u" }] });
  await gasto(c);
  await gasto(c);
  assert.equal(await existencia("CO-01", "Pped"), 7);
  assert.equal((await gasto({ ...c, estado: "ANULADO" })).estado, 200);
  assert.equal(await existencia("CO-01", "Pped"), 2);
  await bien("tecnico", "pedidos", { ...ok, estado: "ATENDIDO" });
});

test("los avisos llegan a quien corresponde y no muestran montos ni clientes", async () => {
  assert.equal((await pedir("tecnico", "PUT", "/dispositivos", { token: TEL })).estado, 200);
  await falla(pedir("tecnico", "PUT", "/dispositivos", { token: "https://otro" }));
  enviados.length = 0;
  await obra("Pavi");
  await orden("Pavi", "CMP-avi");
  await bien("tecnico", "gastos", { id: "GAS-avi", proyectoId: "Pavi", codigo: "G-AVI", tipo: "COMPRA", compraId: "CMP-avi", estado: "ENVIADO", total: 812, items: [] }); // prettier-ignore
  const gs = (await todos("gastos")).find(x => x.id === "GAS-avi");
  await bien("administracion", "gastos", {
    ...gs,
    estado: "PAGADO",
    pago: { id: "PAG-a", metodo: "QR", trans: "AV-1", monto: 812 },
  });
  await espera();
  assert.deepEqual(
    enviados.map(e => e.title),
    ["Tiene una obra asignada", "Materiales por recibir", "Pago efectuado"]
  );
  assert.ok(enviados.every(e => e.to === TEL));
  assert.doesNotMatch(JSON.stringify(enviados), /812|Reservado/);
});

test("el administrador usa la app con las funciones del técnico y en todas las obras", async () => {
  await obra("PM-ADM", []); // sin cuadrilla: un técnico no la ve
  const c = await orden("PM-ADM", "CADM"),
    d = (await pedir("admin", "GET", "/movil/datos")).d;
  assert.equal(d.usuario.rol, "ADMIN");
  assert.equal(d.habilitaciones, null); // no tiene ficha de personal
  assert.ok(d.proyectos.some(p => p.id === "PM-ADM") && d.compras.some(x => x.id === c.id));
  assert.ok(d.compras.every(x => x.items.every(i => i.precio === undefined)));
  const t = (await pedir("tecnico", "GET", "/movil/datos")).d;
  assert.ok(!t.proyectos.some(p => p.id === "PM-ADM"));
  assert.ok(t.habilitaciones && "capAltura" in t.habilitaciones);

  const r = await recibir(c.id, recepcion({ id: "REC-ADM", items: [{ i: 0, ok: 10 }] }), "admin");
  assert.equal(r.estado, 200, JSON.stringify(r.d));
  await bien("admin", "pedidos", {
    id: "PED-ADM", proyectoId: "PM-ADM", codigo: "P-ADM", estado: "PENDIENTE", motivo: "Falta", fecha: "2026-12-29",
    items: [{ desc: "Cinta", cant: 1, u: "u" }],
  }); // prettier-ignore
  await bien("admin", "equipos", { id: "EQP-ADM", proyectoId: "PM-ADM", tipo: "Inversor", marca: "X", modelo: "Y", serie: "S-ADM", estado: "Recibido" }); // prettier-ignore
  const g = await gasto(
    {
      id: "GAS-ADM", proyectoId: "PM-ADM", codigo: "G-ADM", tipo: "COMPRA", estado: "ENVIADO", proveedor: "Casa Luz", tipoDoc: "Factura",
      doc: "ADM-1", fecha: "2026-12-29", total: 900, destino: "OBRA", quien: "DIRECTO", items: [{ desc: "Cinta", cant: 1, u: "u", precio: 900 }],
    },
    "admin"
  ); // prettier-ignore
  assert.equal(g.estado, 200, JSON.stringify(g.d)); // sin pedido previo: él mismo autoriza
});
