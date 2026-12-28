/** Recorrido completo de una obra, cada paso con su perfil, y los huecos por los que un proceso quedaba inconcluso. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { DATOS } from "@sc360/compartido/datos.js";
import { NUCLEO } from "@sc360/compartido/nucleo.js";

import { iniciar, pedir } from "./ayuda.js";

if (!iniciar("proceso")) process.exit(0);
const poner = (q, col, d) => pedir(q, "PUT", `/registros/${col}/${encodeURIComponent(d.id)}`, { datos: d });
const bien = async (q, col, d) => {
  const r = await poner(q, col, d);
  assert.equal(r.estado, 200, `${q} → ${col}/${d.id}: ${JSON.stringify(r.d).slice(0, 300)}`);
  return r.d;
};
const mal = async (q, col, d, motivo) => {
  const r = await poner(q, col, d);
  assert.ok([403, 422].includes(r.estado), `debía rechazarse ${q} → ${col}/${d.id} (${r.estado})`);
  if (motivo) assert.match(r.d.mensaje, motivo);
};
const leer = async (col, id) => (await pedir("admin", "GET", `/registros/${col}/${id}`)).d;
const HOY = NUCLEO.hoy();
const cuadrilla = ["PER-MY07CLQT4K7"]; // la ficha del técnico de demostración
let cuenta = 0;
const nuevo = (pid, x) => ({ id: `R-${pid}-${++cuenta}`, proyectoId: pid, ...x });

async function validar(pid, n) {
  const h = {
    id: `${pid}-H${String(n).padStart(2, "0")}`,
    proyectoId: pid,
    n,
    pct: 10,
    estado: "INICIADO",
    actualizadoEn: new Date().toISOString(),
  };
  await bien("tecnico", "hitos", h);
  for (const cat of DATOS.HITOS[n - 1].fotos) await bien("tecnico", "fotos", nuevo(pid, { cat }));
  if (DATOS.HITOS[n - 1].riesgo.includes("E")) await bien("tecnico", "loto", nuevo(pid, { hito: n }));
  await bien("tecnico", "hitos", { ...h, estado: "CONCLUIDO", pct: 100 });
  await bien("supervisor", "hitos", { ...h, estado: "VALIDADO", pct: 100, validado: { fecha: HOY } });
}

/** Lleva una obra híbrida desde el alta hasta el hito 5 validado. */
async function preparar(pid) {
  await bien("administracion", "proyectos", {
    id: pid,
    cuadrilla,
    codigo: "SC-T-" + pid,
    cliente: "Prueba",
    direccion: "Calle 1",
    tipo: "Híbrida",
    bateria_kwh: 5,
  });
  await bien("director", "extracciones", { id: pid, proyectoId: pid, validado: { nombre: "D", registro: "1" } });
  await validar(pid, 1);
  const techo = {
    dictamen: "APTO", correas: "Bueno", vigas: "Bueno", corrosion: "Ninguna", fisuras: "Ninguna", deformaciones: "Ninguna",
    filtraciones: "Ninguna", capacidad: "Documentada", refuerzo: "No", desprendimiento: "Bajo",
  }; // prettier-ignore
  await bien("supervisor", "inspecciones", { id: pid, proyectoId: pid, general: { fecha: HOY }, techo });
  await validar(pid, 2);
  await validar(pid, 3);
  const c = { id: pid, proyectoId: pid, version: 1, ajustes: {}, dis: {} };
  await bien("supervisor", "computos", c);
  await bien("director", "computos", { ...c, diseno: { nombre: "D", registro: "1" } });
  await validar(pid, 4);
  await bien("director", "computos", {
    ...c,
    diseno: { nombre: "D", registro: "1" },
    congelado: [{ cod: "EQ-01", req: 10, precio: 5 }],
    aprobado: { fecha: HOY, total: 50 },
  });
  await validar(pid, 5);
}
async function comprar(pid, id, hasta = 5) {
  let c = { id, proyectoId: pid, codigo: id, paso: 1, items: [{ cod: "EQ-01", cant: 10, ok: 0, mal: 0 }] };
  await bien("supervisor", "compras", c);
  for (const [p, q] of [
    [2, "director"],
    [3, "administracion"],
    [4, "administracion"],
    [5, "administracion"],
  ])
    // prettier-ignore
    if (p <= hasta) await bien(q, "compras", (c = { ...c, paso: p, ...(p === 5 ? { oc: "OC1" } : {}) }));
  return c;
}

test("una obra híbrida recorre todo el proceso hasta cerrarse", async () => {
  const pid = "Pciclo";
  await preparar(pid);
  const c = await comprar(pid, "CMP-ciclo");
  await validar(pid, 6);
  await bien("almacen", "compras", { ...c, paso: 7, items: [{ ...c.items[0], ok: 10 }], recepciones: [{ id: "r1" }] });
  await validar(pid, 7);

  await bien("supervisor", "personal", {
    id: "PER-T", nombre: "Ana", capAltura: "Sí", venceAltura: "2099-01-01", capElec: "Sí", venceElec: "2099-01-01",
  }); // prettier-ignore
  const seg = nuevo(pid, {
    fecha: HOY,
    ambitos: ["A", "E"],
    presentes: ["PER-T"],
    ...Object.fromEntries(DATOS.CHECK.map(k => [k[0], "SI"])),
  });
  await bien("tecnico", "seguridad", seg);
  await mal("tecnico", "seguridad", { ...seg, autorizado: { fecha: HOY } });
  await bien("seguridad", "seguridad", { ...seg, autorizado: { fecha: HOY } });
  for (const n of [8, 9, 10, 11, 12, 13]) await validar(pid, n);

  // Con baterías, el conexionado espera a que estén montadas.
  for (const n of [15, 16]) await validar(pid, n);
  await mal("tecnico", "hitos", { id: pid + "-H17", proyectoId: pid, n: 17, estado: "INICIADO", pct: 10 }, /hito 14/);
  await validar(pid, 14);
  await validar(pid, 17);

  for (const t of DATOS.PRUEBAS.filter(t => t.obl || t.cond === "bateria"))
    await bien(
      "tecnico",
      "pruebas",
      nuevo(pid, { tipo: t.k, conforme: "Sí", min: 1, max: 3, medido: 2, fuente: "Ficha", fecha: HOY })
    );
  await validar(pid, 18);
  await validar(pid, 19);
  await bien("administracion", "proyectos", { ...(await leer("proyectos", pid)), autoriza_cre: { ref: "A1", fecha: HOY } });
  await validar(pid, 21);
  await validar(pid, 22);
  // Sin monitoreo configurado no hay entrega.
  await mal("tecnico", "hitos", { id: pid + "-H23", proyectoId: pid, n: 23, estado: "INICIADO", pct: 10 }, /hito 20/);
  await validar(pid, 20);
  const firmas = { cliente: "f", supervisor: "f" };
  await bien("supervisor", "actas", nuevo(pid, { tipo: "PROV", firmas }));
  await validar(pid, 23);
  await validar(pid, 24);
  await bien("supervisor", "actas", nuevo(pid, { tipo: "DEF", firmas }));

  // Una versión del cómputo sin aprobar no puede quedar suelta en una obra entregada.
  const comp = await leer("computos", pid);
  await bien("supervisor", "computos", { ...comp, version: 2, aprobado: null, congelado: null });
  const h25 = { id: pid + "-H25", proyectoId: pid, n: 25, pct: 100 };
  await bien("tecnico", "hitos", { ...h25, estado: "INICIADO" });
  await bien("tecnico", "fotos", nuevo(pid, { cat: "DEFINITIVA" }));
  await bien("tecnico", "hitos", { ...h25, estado: "CONCLUIDO" });
  await mal("supervisor", "hitos", { ...h25, estado: "VALIDADO" }, /cómputo/);
  await bien("director", "computos", { ...comp, version: 2 });

  // El servidor comprueba el cierre, no sólo la pantalla.
  const cerrar = async () => ({ ...(await leer("proyectos", pid)), cerrado: { fecha: HOY } });
  await mal("administracion", "proyectos", await cerrar(), /entrega definitiva/);
  await bien("supervisor", "hitos", { ...h25, estado: "VALIDADO" });
  await mal("administracion", "proyectos", await cerrar(), /informe de cierre/);
  await bien("supervisor", "actas", nuevo(pid, { tipo: "CIERRE", firmas: {} }));
  const her = nuevo(pid, { nombre: "Taladro" }), inc = nuevo(pid, { estado: "Abierto" }), dan = nuevo(pid, { estado: "Abierto" }); // prettier-ignore
  await bien("admin", "config", { id: "general", compraDirecta: 500 });
  const g = nuevo(pid, { codigo: "GC", tipo: "COMPRA", estado: "ENVIADO", total: 100, items: [] });
  await bien("almacen", "herramientas", her);
  await bien("tecnico", "incidentes", inc);
  await bien("tecnico", "danos", dan);
  await bien("tecnico", "gastos", g);
  await mal("administracion", "proyectos", await cerrar(), /gasto.*herramienta.*incidente.*daño/);
  await bien("almacen", "herramientas", { ...her, devuelta: HOY });
  await bien("tecnico", "incidentes", { ...inc, estado: "Resuelto" });
  await bien("tecnico", "danos", { ...dan, estado: "Resuelto" });
  const pagado = { ...g, estado: "PAGADO", pago: { id: "PC", metodo: "QR", trans: "C-1", monto: 100 } };
  await bien("administracion", "gastos", pagado);
  await bien("administracion", "proyectos", await cerrar());
  await mal("supervisor", "observaciones", nuevo(pid, { texto: "x" }), /cerrado/);
  // Lo único que se admite después: que el instalador confirme que recibió su pago.
  await mal("tecnico", "gastos", { ...pagado, estado: "RECLAMO" }, /cerrado/);
  await bien("tecnico", "gastos", { ...pagado, estado: "CONFIRMADO" });
});

test("una orden de compra que no se completa se puede terminar", async () => {
  const pid = "Psaldo";
  await preparar(pid);
  const c = await comprar(pid, "CMP-saldo");
  await mal("almacen", "compras", { ...c, paso: 7, items: [{ ...c.items[0], ok: 4 }] }, /falta recibir/i);
  const parcial = await bien("almacen", "compras", { ...c, paso: 6, items: [{ ...c.items[0], ok: 4 }] });
  await mal("administracion", "compras", { ...parcial, rechazada: { fecha: HOY } }, /recib/);
  const fin = { ...parcial, paso: 7, items: [{ ...parcial.items[0], cant: 4 }], saldo: { motivo: "Sin stock" } };
  await mal("almacen", "compras", fin);
  await bien("administracion", "compras", fin);
  const d = await comprar(pid, "CMP-nada");
  await mal("almacen", "compras", { ...d, rechazada: { fecha: HOY } });
  await bien("administracion", "compras", { ...d, rechazada: { fecha: HOY } });
});

test("el pago no se puede alterar al pagar ni al confirmar", async () => {
  await bien("admin", "config", { id: "general", compraDirecta: 500 });
  const pid = "Psaldo";
  const g = nuevo(pid, { codigo: "GX", tipo: "COMPRA", estado: "ENVIADO", total: 100, items: [], proveedor: "A" });
  const pago = { id: "PX", metodo: "QR", trans: "X-1", monto: 100 };
  await mal("tecnico", "gastos", { ...g, pago });
  await bien("tecnico", "gastos", g);
  await mal("tecnico", "gastos", { ...g, pago });
  await mal("administracion", "gastos", { ...g, estado: "PAGADO", total: 900, pago });
  await bien("administracion", "gastos", { ...g, estado: "PAGADO", pago });
  await mal("tecnico", "gastos", { ...g, estado: "CONFIRMADO", pago: { ...pago, monto: 1 } });
  await bien("tecnico", "gastos", { ...g, estado: "RECLAMO", pago });
  await bien("administracion", "gastos", { ...g, estado: "PAGADO", pago: { ...pago, nota: "Revise su cuenta" } });
});

test("lo validado por un profesional no cambia conservando su firma", async () => {
  const pid = "Psaldo";
  const e = await leer("extracciones", pid);
  await mal("supervisor", "extracciones", { ...e, textos: { paneles: "otro" } }, /validaci/);
  await bien("supervisor", "extracciones", { ...e, propuesta: { fecha: HOY } });
  await bien("supervisor", "extracciones", { ...e, textos: { paneles: "otro" }, validado: null });
  const i = await leer("inspecciones", pid);
  const v = { nombre: "D", registro: "1", sustento: "s", doc: "d" };
  await bien("director", "inspecciones", { ...i, techo: { ...i.techo, vigas: "Malo", validacion: v } });
  await mal(
    "supervisor",
    "inspecciones",
    { ...i, techo: { ...i.techo, vigas: "Malo", corrosion: "Severa", validacion: v } },
    /validaci/
  );
  const pid2 = "Pdis";
  await bien("administracion", "proyectos", { id: pid2, codigo: "SC-T-dis", cliente: "X" });
  const c = { id: pid2, proyectoId: pid2, dis: { n_pan: 8 }, diseno: { nombre: "D", registro: "1" } };
  await bien("director", "computos", c);
  await mal("supervisor", "computos", { ...c, dis: { n_pan: 80 } }, /diseño/);
  await bien("supervisor", "computos", { ...c, dis: { n_pan: 80 }, diseno: null });
});

test("los códigos de obra y los números de cotización no se repiten", async () => {
  await bien("administracion", "proyectos", { id: "Pdup1", cuadrilla, codigo: "SC-T-900", cliente: "A" });
  await mal("administracion", "proyectos", { id: "Pdup2", codigo: "sc-t-900", cliente: "B" }, /código/);
  await bien("administracion", "estimaciones", { id: "E1", numero: "COT-T-1", estado: "COTIZADA" });
  await mal("administracion", "estimaciones", { id: "E2", numero: "COT-T-1", estado: "COTIZADA" }, /número/);
  await mal("tecnico", "hitos", { id: "otro", proyectoId: "Pdup1", n: 1, estado: "INICIADO", pct: 1 }, /hito/);
});

test("un registro que la base no admite se rechaza y no traba la cola del teléfono", async () => {
  const r = await poner("tecnico", "observaciones", { id: "R-nulo", proyectoId: "Pdup1", texto: "x", estado: "a\u0000b" });
  assert.equal(r.estado, 422);
  assert.equal(r.d.codigo, "rechazado");
});
