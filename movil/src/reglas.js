/**
 * Lo que la app arma y comprueba antes de guardar, igual que los formularios de la web.
 * Funciones puras: reciben lo escrito en pantalla y devuelven el registro, o lanzan un Error con el motivo.
 */
import { faltaAutorizar, norma, usadoDe } from "@sc360/compartido/gastos.js";
import { aplicarRecepcion, porRecibir } from "@sc360/compartido/recepcion.js";
import { bs, horaValida, hoy, leerNumero, nid, num, r2 } from "./formato.js";

export const ESTADO = {
  ORDEN: ["Por entregar", "gris"],
  ENVIADO: ["Por pagar", "sol"],
  OBSERVADO: ["Por corregir", "mal"],
  PAGADO: ["Pagado", "ok"],
  CONFIRMADO: ["Pagado y recibido", "ok"],
  RECLAMO: ["Pago no recibido", "mal"],
  ANULADO: ["Anulado", "gris"],
};
export const TIPO = { COMPRA: "Compra", TRANSPORTE: "Transporte" };
export const RESPALDOS = ["Factura", "Recibo", "Nota de entrega", "Nota de venta"];
export const TIPOS_EQUIPO = ["Panel solar", "Inversor", "Batería", "Medidor", "Sistema de monitoreo", "Protección"];
export const editable = g => ["ORDEN", "ENVIADO", "OBSERVADO"].includes(g.estado);
export const vigenteQR = q => !q.baja && !q.usado && !(q.vence && q.vence < hoy());
export const direccionDe = p => [p.direccion, p.municipio].filter(Boolean).join(", ");

const no = m => {
  throw new Error(m);
};
const exige = (v, lista) => {
  for (const [k, t] of lista) if (!String(v[k] ?? "").trim()) no(`Falta ${t}.`);
};
const positivo = (t, que) => {
  const n = leerNumero(t);
  if (!(n > 0)) no(`${que} debe ser mayor que cero.`);
  return n;
};
const opcional = (t, que) => {
  const n = leerNumero(t);
  if (n !== null && !(n >= 0)) no(`Revise ${que}.`);
  return n;
};
const hist = (g, uid, t, x) => [...((g && g.historial) || []), { f: new Date().toISOString(), por: uid, t, ...(x ? { x } : {}) }];

const siguiente = (letra, obra, lista, id) =>
  `${obra.codigo}/${letra}${lista.filter(x => x.proyectoId === obra.id).length + 1}-${id.slice(-2)}`;

/** Materiales escritos en pantalla → renglones del registro. */
export function renglones(items, conPrecio) {
  if (!items || !items.length) no("Agregue al menos un material.");
  return items.map((i, k) => {
    const n = i.desc || `Material ${k + 1}`,
      cant = leerNumero(i.cant),
      precio = conPrecio ? leerNumero(i.precio) : null;
    if (!i.desc) no(`${n}: falta el nombre.`);
    if (!(cant > 0)) no(`${n}: la cantidad debe ser mayor que cero.`);
    if (precio !== null && !(precio >= 0)) no(`${n}: revise el precio.`);
    if (!i.u) no(`${n}: falta la unidad.`);
    if (!i.cod && !i.spec) no(`${n}: describa la especificación, porque no está en el catálogo.`);
    return { cod: i.cod || "", desc: i.desc, cant, u: i.u, precio, spec: i.spec || "" };
  });
}

/** ctx: { uid, vista, obra, id, previo } — «previo» es el gasto que se corrige. */
export function armarPedido(v, { vista, obra, id }) {
  const items = renglones(v.items).map(({ cod, desc, cant, u, spec }) => ({ cod, desc, cant, u, spec }));
  exige(v, [["motivo", "para qué lo necesita"]]);
  if (v.para && v.para < hoy()) no("La fecha en que lo necesita ya pasó.");
  return {
    id,
    proyectoId: obra.id,
    codigo: siguiente("P", obra, vista.pedidos, id),
    items,
    motivo: v.motivo.trim(),
    para: v.para || "",
    estado: "PENDIENTE",
    fecha: hoy(),
  };
}

export function armarCompra(v, { uid, vista, obra, id, previo: g }) {
  const items = renglones(v.items, true),
    completos = items.every(i => i.precio !== null),
    suma = r2(items.reduce((a, i) => a + i.cant * (i.precio || 0), 0));
  let total = leerNumero(v.total);
  if (total === null) {
    if (!completos) no("Escriba el total, o el precio de cada material.");
    total = suma;
  }
  if (!(total > 0)) no("El total debe ser mayor que cero.");
  total = r2(total);
  if (completos && suma && Math.abs(suma - total) > 0.5)
    no(`Los precios suman ${bs(suma)} y el total dice ${bs(total)}. Revise cuál corresponde.`);
  exige(v, [
    ["proveedor", "el proveedor"],
    ["tipoDoc", "el tipo de respaldo"],
    ["doc", "el número del respaldo"],
    ["fecha", "la fecha"],
    ["destino", "dónde quedó el material"],
    ["quien", "quién pagó"],
    ["qrId", "el QR de cobro"],
  ]);
  if (v.fecha > hoy()) no("La fecha del respaldo no puede ser futura.");
  if (g && !editable(g)) no("Este gasto ya fue pagado.");
  const n = {
    ...(g || { id, proyectoId: obra.id, tipo: "COMPRA", codigo: siguiente("G", obra, vista.gastos, id) }),
    items,
    total,
    proveedor: v.proveedor.trim(),
    tipoDoc: v.tipoDoc,
    doc: v.doc.trim(),
    fecha: v.fecha,
    destino: v.destino,
    compraId: v.compraId || "",
    pedidoId: v.pedidoId || "",
    quien: v.quien,
    qrId: v.qrId,
    obs: v.obs || "",
    estado: "ENVIADO",
    observado: null,
    historial: hist(g, uid, g ? "Corregido y enviado" : "Enviado a la oficina"),
  };
  const falta = faltaAutorizar(n, {
    directa: vista.general.compraDirecta,
    pedido: vista.pedidos.find(p => p.id === n.pedidoId),
    compra: vista.compras.find(c => c.id === n.compraId),
    usado: usadoDe(n.pedidoId, vista.gastos, n.id),
  });
  if (vista.usuario.rol === "TECNICO" && falta) no(falta);
  const rep = vista.gastos.find(
    x =>
      x.id !== n.id &&
      x.tipo === "COMPRA" &&
      x.estado !== "ANULADO" &&
      norma(x.proveedor) === norma(n.proveedor) &&
      norma(x.doc) === norma(n.doc)
  );
  if (rep) no(`Ese respaldo ya se registró en ${rep.codigo}.`);
  return n;
}

export function armarTransporte(v, { uid, vista, obra, id, previo: g }) {
  const items = renglones(v.items);
  exige(v, [
    ["origenT", "desde dónde sale"],
    ["destinoT", "a dónde va"],
    ["fecha", "la fecha"],
    ["viaje", "el recorrido"],
    ["proveedor", "el transportista"],
    ["momento", "cuándo se paga"],
    ["quien", "quién paga"],
    ["qrId", "el QR de cobro"],
  ]);
  if (norma(v.origenT) === norma(v.destinoT)) no("El origen y el destino son iguales.");
  if (v.hora && !horaValida(v.hora)) no("Revise la hora de salida.");
  if (g && !editable(g)) no("Este transporte ya fue pagado.");
  const flete = positivo(v.flete, "El flete"),
    extra = opcional(v.extra, "los peajes y extras") || 0,
    km = opcional(v.km, "la distancia"),
    ant = v.momento === "ANTICIPO",
    igual = g && g.entrega && g.flete === flete && g.extra === extra;
  return {
    ...(g || { id, proyectoId: obra.id, tipo: "TRANSPORTE", codigo: siguiente("G", obra, vista.gastos, id) }),
    items,
    origenT: v.origenT.trim(),
    destinoT: v.destinoT.trim(),
    fecha: v.fecha,
    hora: v.hora || "",
    viaje: v.viaje,
    km,
    proveedor: v.proveedor.trim(),
    tel: v.tel || "",
    vehiculo: v.vehiculo || "",
    placa: v.placa || "",
    flete,
    extra,
    total: igual ? g.total : r2(flete + extra),
    momento: v.momento,
    quien: v.quien,
    qrId: v.qrId,
    obs: v.obs || "",
    observado: null,
    estado: ant || (g && g.entrega) ? "ENVIADO" : "ORDEN",
    historial: hist(g, uid, g ? "Orden corregida" : ant ? "Orden creada, pago por adelantado" : "Orden creada"),
  };
}

/** El costo final sólo se cambia si se paga al entregar y todavía no se pagó. */
export const cobraAlEntregar = g => g.momento === "ENTREGA" && editable(g);
export const COMPLETA = "Completa y sin daños";
export const CON_DANOS = "Con faltantes o daños";

/** Devuelve { gasto, observacion }: si la carga llegó mal, el supervisor recibe una observación. */
export function armarEntrega(v, { uid, vista, obra, previo: g }) {
  exige(v, [
    ["fecha", "la fecha"],
    ["doc", "el número de recibo o nota"],
    ["recibio", "quién recibió"],
    ["estado", "cómo llegó la carga"],
  ]);
  if (!horaValida(v.hora)) no("Revise la hora.");
  if (v.fecha > hoy()) no("La fecha de entrega no puede ser futura.");
  const mal = v.estado === CON_DANOS,
    pasa = cobraAlEntregar(g),
    km = opcional(v.km, "la distancia"),
    acordado = r2(g.flete + g.extra),
    total = pasa ? r2(positivo(v.total, "El costo")) : g.total;
  if (mal && !(v.detalle || "").trim()) no("Describa qué faltó o se dañó.");
  if (pasa && Math.abs(total - acordado) > 0.009 && !(v.motivo || "").trim())
    no(`El costo acordado era ${bs(acordado)}. Explique por qué cambió.`);
  const rep = vista.gastos.find(
    x =>
      x.id !== g.id &&
      x.estado !== "ANULADO" &&
      x.entrega &&
      norma(x.proveedor) === norma(g.proveedor) &&
      norma(x.entrega.doc) === norma(v.doc)
  );
  if (rep) no(`Ese recibo ya se registró en ${rep.codigo}.`);
  const entrega = {
    fecha: v.fecha,
    hora: v.hora,
    doc: v.doc.trim(),
    recibio: v.recibio.trim(),
    estado: v.estado,
    detalle: mal ? v.detalle.trim() : "",
    motivo: pasa ? v.motivo || "" : (g.entrega || {}).motivo || "",
  };
  return {
    gasto: {
      ...g,
      km,
      total,
      entrega,
      observado: pasa ? null : g.observado || null,
      estado: pasa ? "ENVIADO" : g.estado,
      historial: hist(g, uid, pasa ? "Entregado y enviado a pago" : "Entrega registrada"),
    },
    observacion:
      mal && (g.entrega || {}).detalle !== entrega.detalle
        ? {
            id: nid("OBS"),
            proyectoId: g.proyectoId,
            texto: `Transporte ${g.codigo}: ${entrega.detalle}`,
            origen: "Instalador",
            informo: entrega.recibio,
            responsable: obra.supervisor || "",
            limite: "",
            estado: "Abierta",
            fecha: hoy(),
          }
        : null,
  };
}

export const confirmarPago = (g, uid) => {
  if (g.estado !== "PAGADO") no("Este gasto ya cambió de estado.");
  return { ...g, estado: "CONFIRMADO", confirmado: { por: uid, fecha: hoy() }, historial: hist(g, uid, "Pago recibido") };
};
export const reclamarPago = (g, uid, texto) => {
  if (g.estado !== "PAGADO") no("Este gasto ya cambió de estado.");
  if (!texto.trim()) no("Cuente qué pasó.");
  return {
    ...g,
    estado: "RECLAMO",
    reclamo: { por: uid, fecha: hoy(), texto: texto.trim() },
    historial: hist(g, uid, "Pago no recibido", texto.trim()),
  };
};
export const anularGasto = (g, uid, motivo) => {
  if (!editable(g)) no("Un gasto pagado no se anula.");
  if (!motivo.trim()) no("Escriba el motivo.");
  return {
    ...g,
    estado: "ANULADO",
    anulado: { por: uid, fecha: hoy(), motivo: motivo.trim() },
    historial: hist(g, uid, "Anulado", motivo.trim()),
  };
};

/** v: { proveedor, factura, fecha, hora, responsable, rechazo, obs, items: { [i]: { ok, mal, marca, modelo, series: [] } } } */
export function armarRecepcion(v, { uid, vista, compra, id }) {
  if (!horaValida(v.hora)) no("Revise la hora.");
  if (v.fecha > hoy()) no("La fecha de recepción no puede ser futura.");
  const pend = porRecibir(compra),
    items = pend.map(x => {
      const d = (v.items || {})[x.i] || {},
        ok = leerNumero(d.ok),
        mal = leerNumero(d.mal);
      if (ok === null && !v.rechazo) no(`${x.desc}: falta el conteo. Si no llegó nada, escriba 0.`);
      if (Number.isNaN(ok) || Number.isNaN(mal)) no(`${x.desc}: revise la cantidad.`);
      return {
        i: x.i,
        ok: v.rechazo ? 0 : ok,
        mal: mal || 0,
        marca: d.marca || "",
        modelo: d.modelo || "",
        series: v.rechazo ? [] : d.series || [],
      };
    }),
    igual = items.every((x, k) => x.ok === pend[k].pend && !x.mal),
    r = {
      id,
      proveedor: (v.proveedor || "").trim(),
      factura: (v.factura || "").trim(),
      fecha: v.fecha,
      hora: v.hora,
      responsable: v.responsable,
      resultado: v.rechazo ? "Rechazo" : igual ? "Aceptación total" : "Aceptación parcial",
      obs: (v.obs || "").trim(),
      items,
    };
  for (const x of items)
    for (const s of x.series) {
      const e = vista.equipos.find(q => q.serie === s);
      if (e)
        no(
          `La serie ${s} ya está registrada en ${(vista.proyectos.find(p => p.id === e.proyectoId) || {}).codigo || "otra obra"}.`
        );
    }
  aplicarRecepcion(compra, r, { usuario: uid, dia: hoy() });
  return r;
}

/** ¿Se puede agregar esta serie a la lista? Devuelve el motivo si no, o "". */
export function serieNueva(s, lista, vista) {
  if (!s || s.length > 80) return "Ese código no parece una serie.";
  if (lista.includes(s)) return "Ese código ya está en la lista.";
  const e = vista.equipos.find(q => q.serie === s);
  return e ? `Ya registrado en ${(vista.proyectos.find(p => p.id === e.proyectoId) || {}).codigo || "otra obra"}: ${s}` : "";
}

/** Cómo saludar: el primer nombre, con su título si lo tiene («Arq. Alvaro»). */
export const trato = n => (n.trim().match(/^(?:(?:arq|ing|lic|dr|dra|sr|sra|tec|téc|univ)\.?\s+)?\S+/i) || [""])[0];

/** Texto corto de lo que falta recibir de una orden. */
export const resumenOrden = c => porRecibir(c).map(x => `${x.desc}: ${num(x.pend)} ${x.u || ""}`.trim());

/** Lo que el técnico tiene por hacer, de lo más urgente a lo menos. */
export function tareas(v, uid) {
  const o = [],
    codigo = id => (v.proyectos.find(p => p.id === id) || {}).codigo || "",
    mios = v.gastos.filter(g => !g.creadoPor || g.creadoPor === uid);
  for (const g of mios) {
    if (g.estado === "PAGADO")
      o.push({
        ir: "/gastos/" + g.id,
        obra: g.proyectoId,
        t: `Pago efectuado: ${bs(g.total)}`,
        d: `${g.codigo}. Confirme si lo recibió.`,
        c: "ok",
      });
    if (g.estado === "OBSERVADO")
      o.push({
        ir: "/gastos/" + g.id,
        obra: g.proyectoId,
        t: `Falta corregir ${g.codigo}`,
        d: (g.observado || {}).motivo || "",
        c: "mal",
      });
  }
  for (const p of v.pedidos)
    if (p.estado === "TECNICO" && (!p.creadoPor || p.creadoPor === uid))
      o.push({
        ir: "/pedidos/" + p.id,
        obra: p.proyectoId,
        t: "Puede comprar su pedido",
        d: `${p.codigo} · hasta ${bs(((p.respuesta || {}).tope || 0) - usadoDe(p.id, v.gastos))}`,
        c: "ok",
      });
  for (const c of v.compras)
    if (c.paso < 7)
      o.push({
        ir: "/recibir/" + c.id,
        obra: c.proyectoId,
        t: "Materiales por recibir",
        d: [codigo(c.proyectoId), c.codigo, c.proveedor].filter(Boolean).join(" · "),
        c: "sol",
      });
  for (const g of mios)
    if (g.tipo === "TRANSPORTE" && !g.entrega && g.estado !== "ANULADO")
      o.push({
        ir: "/gastos/" + g.id,
        obra: g.proyectoId,
        t: "Transporte por entregar",
        d: `${g.codigo} · ${g.proveedor}`,
        c: "gris",
      });
  return o;
}
