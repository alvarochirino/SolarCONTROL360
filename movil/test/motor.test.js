/** Cola sin señal, con un servidor simulado. Uso: npm test (dentro de movil/) */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { crearMotor, usaLaApp } from "../src/motor.js";

let mem, cola, secreto, red, pedidos, rechazar, datos;
const almacen = {
  leer: async k => structuredClone(mem.get(k) ?? null),
  poner: async (k, v) => void (v === null ? mem.delete(k) : mem.set(k, structuredClone(v))),
  listar: async p => [...mem].filter(([k]) => k.startsWith(p)).map(([, v]) => v),
  cola: {
    todo: async () => [...cola.values()].map(e => structuredClone(e)),
    poner: async e => void cola.set(e.id, structuredClone(e)),
    quitar: async id => void cola.delete(id),
  },
  secreto: { leer: async () => secreto, poner: async v => void (secreto = v) },
};
const caida = () => Object.assign(new Error("sin conexión"), { code: "sin_red" });
const api = {
  usar() {},
  async pedir(m, r, d) {
    if (!red) throw caida();
    if (r === "/sesion" && m === "POST") return { token: "t".repeat(30) };
    if (r === "/sesion" && m === "GET") return { usuario: { id: d?.id || quien, nombre: "Ana", tipo: "EQUIPO", rol: "TECNICO" } };
    if (r === "/movil/datos") return structuredClone(datos);
    if (m === "DELETE") return {};
    const id = d.recepcion?.id || d.datos.id;
    if (rechazar[id]) throw Object.assign(new Error(rechazar[id]), { definitivo: true, code: "rechazado" });
    pedidos.push(id);
    return {};
  },
  subir: async () => {
    if (!red) throw caida();
    pedidos.push("archivo");
    return { id: "a".repeat(32) };
  },
};
let quien;
const nuevo = () =>
  crearMotor({ almacen, api, archivos: { existe: async u => u !== "perdida", limpiar: async () => {} }, espera: 0 });
const gasto = (id, x = {}) => ({
  tipo: "gasto",
  col: "gastos",
  titulo: id,
  datos: { id, proyectoId: "P", estado: "ENVIADO", total: 5 },
  ...x,
});
const foto = (id, ref, local = "f") => ({ tipo: "archivo", col: "fotos", datos: { id, ref, local, mime: "image/jpeg" } });
const quieto = m => m.sincronizar();
let m;
beforeEach(async () => {
  mem = new Map();
  cola = new Map();
  secreto = "";
  red = true;
  pedidos = [];
  rechazar = {};
  quien = "ana";
  datos = {
    proyectos: [{ id: "P", codigo: "SC-1" }],
    compras: [{ id: "C", proyectoId: "P", paso: 5, items: [{ cod: "EQ-01", desc: "Panel", u: "u", cant: 4 }] }],
  };
  m = nuevo();
  await m.iniciar();
  await m.entrar("https://x", "a", "b");
});

test("sin señal se guarda, se ve y se envía en orden al volver, también si la app se cerró", async () => {
  red = false;
  await m.guardar(foto("F1", "G1"), gasto("G1"));
  await m.guardar(gasto("G2", { datos: { id: "G2", estado: "ORDEN" } }));
  await quieto(m);
  assert.equal(m.leer().sinRed, true);
  assert.deepEqual(
    m.vista().gastos.map(g => g.id),
    ["G1", "G2"]
  );
  assert.equal(m.vista().gastos[0].creadoPor, "ana");
  assert.equal(pedidos.length, 0);
  m = nuevo(); // se cierra y se vuelve a abrir
  await m.iniciar();
  assert.equal(m.leer().cola.length, 3);
  assert.equal(m.vista().proyectos.length, 1, "los datos siguen sin señal");
  red = true;
  await quieto(m);
  assert.deepEqual(pedidos, ["archivo", "F1", "G1", "G2"]);
  assert.equal(cola.size, 0);
});

test("un rechazo no traba lo demás, y corregirlo respeta el orden", async () => {
  red = false;
  rechazar = { Q1: "El QR no es válido." };
  await m.guardar({ tipo: "registro", col: "qrs", datos: { id: "Q1", proyectoId: "P" } });
  await m.guardar(gasto("G1", { usa: ["qrs/Q1"] }));
  await m.guardar(gasto("G2"));
  red = true;
  await quieto(m);
  assert.deepEqual(pedidos, ["G2"], "lo que depende del rechazado espera");
  const q = m.leer().cola[0];
  assert.equal(q.error, "El QR no es válido.");
  assert.ok(m.detenidos().size === 2 && !m.vista().gastos.some(g => g.id === "G1"));
  rechazar = {};
  await m.guardar({ tipo: "registro", col: "qrs", datos: { id: "Q1", proyectoId: "P", banco: "B" } });
  await quieto(m);
  assert.deepEqual(pedidos, ["G2", "Q1", "G1"]);
  assert.equal(cola.size, 0);
});

test("descartar un rechazo quita también lo hecho encima", async () => {
  rechazar = { G1: "No." };
  red = false;
  await m.guardar(gasto("G1"));
  await m.guardar(gasto("G1", { datos: { id: "G1", estado: "ANULADO" } }));
  red = true;
  await quieto(m);
  await m.descartar(m.leer().cola[0].id);
  assert.equal(m.leer().cola.length, 0);
});

test("la recepción se ve al instante y no se suma dos veces cuando llega del servidor", async () => {
  red = false;
  const recepcion = {
    id: "R1",
    proveedor: "S",
    factura: "1",
    fecha: "2026-01-01",
    hora: "10:00",
    responsable: "Ana",
    resultado: "Aceptación parcial",
    obs: "falta uno",
    items: [{ i: 0, ok: 3, series: ["A"] }],
  };
  await m.guardar({ tipo: "recepcion", compraId: "C", recepcion });
  assert.equal(m.vista().compras[0].items[0].ok, 3);
  assert.equal(m.vista().equipos[0].serie, "A");
  red = true;
  datos.compras[0] = {
    ...datos.compras[0],
    paso: 6,
    items: [{ ...datos.compras[0].items[0], ok: 3 }],
    recepciones: [{ id: "R1" }],
  };
  await quieto(m);
  assert.equal(m.vista().compras[0].items[0].ok, 3);
});

test("cada persona tiene su cola, y salir no pierde lo pendiente", async () => {
  red = false;
  await m.guardar(gasto("G1"));
  await quieto(m);
  await m.salir();
  assert.equal(secreto, "");
  red = true;
  quien = "beto";
  await m.entrar("https://x", "b", "b");
  assert.equal(m.leer().cola.length, 0);
  assert.deepEqual(pedidos, [], "lo de Ana no se envía con la cuenta de Beto");
  await m.salir();
  quien = "ana";
  await m.entrar("https://x", "a", "b");
  await quieto(m);
  assert.deepEqual(pedidos, ["G1"]);
});

test("si la foto se perdió se avisa, y el gasto llega igual", async () => {
  await m.guardar(foto("F1", "G1", "perdida"), gasto("G1"));
  await quieto(m);
  assert.deepEqual(pedidos, ["G1"]);
  assert.match(m.leer().cola[0].error, /ya no está/);
});

test("entran el administrador y los perfiles de obra; los de oficina usan la consola", () => {
  for (const r of ["ADMIN", "TECNICO", "SUPERVISOR", "ALMACEN"]) assert.equal(usaLaApp(r), true, r);
  for (const r of ["DIRECTOR", "SEGURIDAD", "ADMINISTRACION", "CONSULTA", null]) assert.equal(usaLaApp(r), false, String(r));
});
