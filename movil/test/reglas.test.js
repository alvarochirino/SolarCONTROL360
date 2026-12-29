import assert from "node:assert/strict";
import { test } from "node:test";
import { direccion } from "../src/api.js";
import { bs, hoy, leerFecha, leerNumero, num } from "../src/formato.js";
import {
  trato,
  anularGasto,
  armarCompra,
  armarEntrega,
  armarPedido,
  armarRecepcion,
  armarTransporte,
  confirmarPago,
  serieNueva,
  tareas,
} from "../src/reglas.js";

const obra = { id: "P", codigo: "SC-1", supervisor: "Luz" };
const vista = x => ({
  usuario: { rol: "TECNICO" },
  general: { compraDirecta: 100 },
  proyectos: [obra],
  gastos: [],
  pedidos: [],
  compras: [],
  equipos: [],
  ...x,
});
const ctx = (x, v) => ({ uid: "u", vista: vista(v), obra, id: "GAS-1", ...x });
const it = [{ cod: "CO-01", desc: "Cinta", cant: "2", u: "u", precio: "12,50" }];
const compra = {
  items: it,
  total: "",
  proveedor: "Ferretería",
  tipoDoc: "Factura",
  doc: "10",
  fecha: hoy(),
  destino: "OBRA",
  quien: "REPOSICION",
  qrId: "Q",
};

test("números y fechas como se escriben en Bolivia", () => {
  assert.deepEqual(["1.234,50", "1234.5", "1.500", "0,5", "", "1,", "abc", "0.125"].map(leerNumero), [
    1234.5,
    1234.5,
    1500,
    0.5,
    null,
    1,
    NaN,
    0.125,
  ]);
  assert.equal(bs(1234567.5), "Bs 1.234.567,50");
  assert.equal(num(3.1), "3,1");
  assert.equal(leerFecha("5/2/2026"), "2026-02-05");
  assert.equal(leerFecha("31/02/2026"), "");
});
test("la dirección del servidor exige https", () => {
  assert.equal(direccion("obras.empresa.com/"), "https://obras.empresa.com");
  assert.throws(() => direccion("http://192.168.0.5:3000"), /https/);
  assert.equal(direccion("http://192.168.0.5:3000", true), "http://192.168.0.5:3000");
});
test("compra: suma, límite, orden vigente y recibo repetido", () => {
  const g = armarCompra(compra, ctx());
  assert.equal(g.total, 25);
  assert.equal(g.estado, "ENVIADO");
  assert.throws(() => armarCompra({ ...compra, total: "90" }, ctx()), /suman/);
  const cara = { ...compra, items: [{ ...it[0], precio: "" }], total: "150" };
  assert.throws(() => armarCompra(cara, ctx()), /más de Bs 100/);
  const pedidos = [{ id: "D", proyectoId: "P", estado: "TECNICO", respuesta: { tope: 200 } }];
  assert.equal(armarCompra({ ...cara, pedidoId: "D" }, ctx({}, { pedidos })).total, 150);
  assert.throws(() => armarCompra(compra, ctx({}, { gastos: [{ ...g, id: "X", codigo: "G-X" }] })), /G-X/);
  assert.equal(armarCompra(compra, ctx({ previo: g }, { gastos: [g] })).historial.length, 2, "corregir no choca consigo mismo");
  assert.throws(() => anularGasto({ ...g, estado: "PAGADO" }, "u", "x"), /pagado/);
  assert.equal(confirmarPago({ ...g, estado: "PAGADO" }, "u").estado, "CONFIRMADO");
});
test("transporte y entrega: costo cambiado y daños", () => {
  const t = {
    items: it,
    origenT: "Almacén",
    destinoT: "Obra",
    fecha: hoy(),
    viaje: "Ida",
    proveedor: "Tito",
    flete: "100",
    extra: "20",
    momento: "ENTREGA",
    quien: "DIRECTO",
    qrId: "Q",
  };
  const g = armarTransporte(t, ctx());
  assert.deepEqual([g.estado, g.total], ["ORDEN", 120]);
  const e = { fecha: hoy(), hora: "10:30", doc: "7", recibio: "Ana", estado: "Con faltantes o daños", total: "150", km: "" };
  assert.throws(() => armarEntrega(e, ctx({ previo: g })), /faltó o se dañó/);
  assert.throws(() => armarEntrega({ ...e, detalle: "Vidrio roto" }, ctx({ previo: g })), /acordado/);
  const r = armarEntrega({ ...e, detalle: "Vidrio roto", motivo: "Espera" }, ctx({ previo: g }));
  assert.deepEqual([r.gasto.estado, r.gasto.total, r.observacion.responsable], ["ENVIADO", 150, "Luz"]);
});
test("recepción: exige contar y deduce el resultado", () => {
  const c = { id: "C", proyectoId: "P", paso: 5, items: [{ cod: "EQ-01", desc: "Panel", u: "u", cant: 4 }] };
  const v = { proveedor: "S", factura: "1", fecha: hoy(), hora: "10:00", responsable: "Ana", items: {} };
  const c1 = (i, x) =>
    armarRecepcion({ ...v, items: { 0: i }, ...x }, ctx({ compra: c }, { equipos: [{ serie: "Z", proyectoId: "P" }] }));
  assert.throws(() => c1({}), /falta el conteo/);
  assert.equal(c1({ ok: "4" }).resultado, "Aceptación total");
  assert.throws(() => c1({ ok: "3" }), /diferencias/);
  assert.equal(c1({ ok: "3" }, { obs: "Falta uno" }).resultado, "Aceptación parcial");
  assert.equal(c1({}, { rechazo: true, obs: "Todo roto" }).resultado, "Rechazo");
  assert.throws(() => c1({ ok: "5" }), /más de lo que falta/);
  assert.throws(() => c1({ ok: "4", series: ["Z"] }), /ya está registrada en SC-1/);
  assert.equal(serieNueva("N", [], vista()), "");
});
test("pedido y tareas del día", () => {
  const p = armarPedido({ items: it, motivo: "Se acabó" }, ctx({ id: "PED-12" }));
  assert.equal(p.estado, "PENDIENTE");
  assert.throws(() => armarPedido({ items: [{ desc: "Raro", cant: "1", u: "u" }], motivo: "x" }, ctx()), /especificación/);
  const l = tareas(
    vista({ gastos: [{ id: "G", estado: "PAGADO", total: 5, codigo: "G1" }], compras: [{ id: "C", paso: 5, items: [] }] }),
    "u"
  );
  assert.deepEqual(
    l.map(x => x.ir),
    ["/gastos/G", "/recibir/C"]
  );
});

test("saluda por el nombre y no sólo por el título", () => {
  assert.equal(trato("Arq. Alvaro Chirino"), "Arq. Alvaro");
  assert.equal(trato("Juan Pérez"), "Juan");
  assert.equal(trato(""), "");
});
