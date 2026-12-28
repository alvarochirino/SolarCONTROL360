import assert from "node:assert/strict";
import { test } from "node:test";
import { DATOS } from "../src/datos.js";
import { contextoDeObra, impedimentos } from "../src/expediente.js";
import { NUCLEO } from "../src/nucleo.js";
import { existenciasDe, faltaAutorizar } from "../src/gastos.js";
import { aplicarRecepcion, porRecibir } from "../src/recepcion.js";
import { PREDIM } from "../src/predim.js";
import comercial from "../../base-de-datos/semillas/base/comercial.json" with { type: "json" };

const vacio = { hitos: [], fotos: [], compras: [], segs: [], lotos: [], pruebas: [], obs: [], cambios: [], actas: [] };
const obra = { id: "P1", cliente: "X", tipo: "On-grid", bateria_kwh: 0 };

test("las fórmulas aceptan funciones en español y rechazan código", () => {
  assert.equal(NUCLEO.evaluar("techo(n_pan/3)*2", { n_pan: 10 }), 8);
  assert.throws(() => NUCLEO.evaluar("process.exit()", {}));
});

test("hay 25 hitos y el 2 espera al 1", () => {
  assert.equal(DATOS.HITOS.length, 25);
  assert.match(NUCLEO.bloqueosInicio(2, contextoDeObra(obra, vacio, {}, "2026-12-28"))[0], /hito 1/);
});

test("el hito 1 no se valida sin un profesional que revise los datos", () => {
  const b = NUCLEO.bloqueosCierre(1, contextoDeObra(obra, vacio, {}, "2026-12-28"));
  assert.ok(b.some(x => /no están validados/.test(x)));
});

test("un checklist con capacitación vencida no se autoriza", () => {
  const c = { fecha: "2026-12-28", ambitos: ["A"], presentes: ["a"], ...Object.fromEntries(DATOS.CHECK.map(x => [x[0], "SI"])) };
  assert.equal(impedimentos(c, () => ({ nombre: "Ana", capAltura: "Sí", venceAltura: "2027-01-01" })).length, 0);
  assert.match(impedimentos(c, () => ({ nombre: "Ana", capAltura: "Sí", venceAltura: "2026-01-01" }))[0], /Ana/);
});

test("el predimensionador reproduce las cotizaciones reales con menos de 1 % de diferencia", () => {
  for (const [n, precio] of [
    [4, 38200],
    [6, 43700],
    [12, 62800],
  ]) {
    // prettier-ignore
    const r = PREDIM.estimar({ base: "paneles", n, inv_kw: 6 }, comercial, []);
    assert.ok(Math.abs(r.p.sf_bs / precio - 1) < 0.01, `${n} paneles: ${r.p.sf_bs}`);
  }
});

test("la recepción calcula existencias y equipos, y repetirla da los mismos identificadores", () => {
  const compra = { id: "C", proyectoId: "P", paso: 5, items: [{ cod: "EQ-01", desc: "Panel", u: "u", cant: 4 }, { cod: "DC-01", desc: "Cable", u: "m", cant: 10, ok: 10 }] }; // prettier-ignore
  const r = { id: "R", proveedor: "S", factura: "1", fecha: "2026-01-02", responsable: "Ana", resultado: "Aceptación parcial", obs: "Falta uno", items: [{ i: 0, ok: 3, mal: 1, series: ["A", " A ", "B"] }] }; // prettier-ignore
  const x = { usuario: "u", dia: "2026-01-02" },
    n = aplicarRecepcion(compra, r, x);
  assert.deepEqual(porRecibir(compra).map(i => i.i), [0]); // prettier-ignore
  assert.equal(n.compra.paso, 6);
  assert.deepEqual(n.movimientos.map(m => [m.id, m.cant, m.destino]), [["MOV-R-0", 3, "P"]]); // prettier-ignore
  assert.deepEqual(n.equipos.map(e => e.serie), ["A", "B"]); // prettier-ignore
  assert.deepEqual(aplicarRecepcion(compra, r, x), n);
  assert.equal(compra.items[0].ok, undefined, "no modifica la orden recibida");
  for (const [mal, motivo] of [
    [{ obs: "" }, /diferencias/],
    [{ items: [{ i: 0, ok: 5 }] }, /más de lo que falta/],
    [{ resultado: "Aceptación total" }, /parcial/],
    [{ factura: "" }, /factura/],
    [{ items: [{ i: 0, ok: -1 }] }, /negativas/],
  ])
    // prettier-ignore
    assert.throws(() => aplicarRecepcion(compra, { ...r, ...mal }, x), motivo);
});

test("autorización de compras del técnico", () => {
  const g = { tipo: "COMPRA", proyectoId: "P", total: 100 },
    pedido = { proyectoId: "P", estado: "TECNICO", respuesta: { tope: 150 } };
  assert.match(faltaAutorizar(g, {}), /necesitan autorización/);
  assert.equal(faltaAutorizar(g, { directa: 100 }), "");
  assert.equal(faltaAutorizar({ ...g, pedidoId: "D" }, { pedido }), "");
  assert.match(faltaAutorizar({ ...g, pedidoId: "D" }, { pedido, usado: 60 }), /quedan Bs 90/);
  assert.match(faltaAutorizar({ ...g, pedidoId: "D" }, { pedido: { ...pedido, proyectoId: "Q" }, directa: 999 }), /no autoriza/);
  assert.match(faltaAutorizar({ ...g, compraId: "C" }, { directa: 999 }), /no está vigente/);
  assert.deepEqual(existenciasDe({ ...g, destino: "ALMACEN", items: [{ cod: "X", cant: 2 }, { cod: "", cant: 1 }] }), { "X|": 2 }); // prettier-ignore
});
