/** Gastos de obra: quien registra no paga, el monto pagado coincide y lo pagado no se modifica. */
import { faltaAutorizar, norma, usadoDe } from "@sc360/compartido/gastos.js";
import { invalido, noPermitido } from "../../../config/errores.js";

const PAGABLE = ["ENVIADO", "RECLAMO"];
const PAGADO = ["PAGADO", "CONFIRMADO", "RECLAMO"];
const FIJOS = ["total", "items", "qrId", "proveedor", "fecha", "tipo"];
const difiere = (a, b, ks) => ks.some(k => JSON.stringify(a?.[k] ?? null) !== JSON.stringify(b?.[k] ?? null));

/** Un mismo recibo no se cobra dos veces, tampoco si lo registran dos personas sin señal. */
async function reciboRepetido(ahora, c) {
  const doc = ahora.tipo === "TRANSPORTE" ? ahora.entrega?.doc : ahora.tipo === "COMPRA" && ahora.doc;
  if (!norma(doc) || !norma(ahora.proveedor)) return;
  await c.query("SELECT pg_advisory_xact_lock(hashtext('gastos.recibo'))");
  const r = await c.query(
    `SELECT codigo, datos ->> 'proveedor' AS proveedor, CASE WHEN tipo = 'TRANSPORTE' THEN datos #>> '{entrega,doc}' ELSE datos ->> 'doc' END AS doc
     FROM obra.gastos WHERE tipo = $1 AND id <> $2 AND estado <> 'ANULADO'`,
    [ahora.tipo, ahora.id]
  );
  const rep = r.rows.find(x => norma(x.doc) === norma(doc) && norma(x.proveedor) === norma(ahora.proveedor));
  if (rep) throw invalido(`Ese recibo ya se registró en ${rep.codigo}.`);
}

/** Un técnico compra con autorización, salvo montos menores al que fija la oficina. */
async function autorizado(ahora, c, repo) {
  const pedido = ahora.pedidoId ? await repo.leer("pedidos", ahora.pedidoId, c, true) : null;
  const falta = faltaAutorizar(ahora, {
    directa: (await repo.leer("config", "general", c))?.compraDirecta,
    pedido,
    compra: ahora.compraId ? await repo.leer("compras", ahora.compraId, c) : null,
    usado: pedido ? usadoDe(pedido.id, await repo.deProyecto("gastos", ahora.proyectoId, c), ahora.id) : 0,
  });
  if (falta) throw invalido(falta);
}

export async function gastos({ antes, ahora, nuevo, cambios, usuario, demo, puede, c, repo }) {
  if (demo) return;
  const de = antes.estado, a = ahora.estado, propio = antes.creadoPor === usuario.id; // prettier-ignore
  const tecnico = usuario.rol === "TECNICO";
  if (tecnico && !nuevo && !propio) throw noPermitido("Ese gasto lo registró otra persona.");
  if (a !== "ANULADO" && (nuevo || ["doc", "entrega", "proveedor", "tipo"].some(k => cambios.includes(k))))
    await reciboRepetido(ahora, c);
  if (tecnico && a !== "ANULADO" && (nuevo || ["total", "tipo", "pedidoId", "compraId"].some(k => cambios.includes(k))))
    await autorizado(ahora, c, repo);
  if (nuevo) {
    if (!puede("gasto")) throw noPermitido();
    if (!["ORDEN", "ENVIADO", "REGISTRADO"].includes(a)) throw invalido("El gasto debe enviarse a revisión.");
    if (ahora.pago) throw invalido("El pago se registra después, desde la oficina.");
    return;
  }
  if (de === "ANULADO") throw invalido("El gasto está anulado.");
  if ((antes.pago || a === "PAGADO") && cambios.some(k => FIJOS.includes(k))) throw invalido("Un gasto pagado no se modifica.");
  // El comprobante entra una sola vez, al pagar; después la oficina sólo puede agregarle una nota.
  if (cambios.includes("pago")) {
    if (a !== "PAGADO") throw invalido("El comprobante de un pago no se modifica.");
    const claves = Object.keys({ ...antes.pago, ...ahora.pago }).filter(k => k !== "nota");
    if (antes.pago && ahora.pago?.id === antes.pago.id && difiere(antes.pago, ahora.pago, claves))
      throw invalido("El comprobante de un pago no se modifica.");
  }
  if (antes.pago && a === de) {
    // Un transporte pagado por adelantado todavía debe registrar su entrega.
    if (!puede("gasto") || cambios.some(k => !["entrega", "historial", "km", "observado"].includes(k)))
      throw invalido("Un gasto pagado no se modifica.");
    return;
  }
  if (a === "PAGADO" && !(de === "RECLAMO" && antes.pago && ahora.pago?.id === antes.pago.id)) {
    if (!puede("pagar")) throw noPermitido("Los pagos los registra la oficina.");
    if (propio && !usuario.propietario) throw noPermitido("Quien registra un gasto no puede pagarlo.");
    if (!PAGABLE.includes(de)) throw invalido("Ese gasto ya cambió de estado.");
    const p = ahora.pago || {};
    if (!p.trans || !p.metodo || !p.id) throw invalido("Falta el comprobante del pago.");
    if (Math.abs(p.monto - antes.total) > 0.009) throw invalido("El monto pagado no coincide con el gasto.");
    const usados = (
      await c.query(
        "SELECT codigo, datos -> 'pago' AS pago FROM obra.gastos WHERE datos #>> '{pago,metodo}' = $1 AND datos #>> '{pago,id}' <> $2",
        [p.metodo, p.id]
      )
    ).rows;
    const rep = usados.find(x => norma(x.pago.trans) === norma(p.trans));
    if (rep) throw invalido(`Ese comprobante ya se usó en ${rep.codigo}.`);
  } else if (a === "PAGADO" && de === "RECLAMO") {
    if (!puede("pagar")) throw noPermitido();
  } else if (a === "CONFIRMADO" || (a === "RECLAMO" && de !== "RECLAMO")) {
    if (de !== "PAGADO") throw invalido("Ese gasto ya cambió de estado.");
    if (!propio && !usuario.propietario) throw noPermitido("Lo confirma quien registró el gasto.");
  } else if (a === "OBSERVADO" && de !== "OBSERVADO") {
    if (!puede("pagar")) throw noPermitido();
    if (de !== "ENVIADO") throw invalido("Ese gasto ya cambió de estado.");
  } else if (a === "ANULADO") {
    if (PAGADO.includes(de)) throw invalido("Un gasto pagado no se anula.");
    if (!propio && !puede("pagar")) throw noPermitido("Sólo puede anularlo quien lo registró o la oficina.");
  } else if (PAGADO.includes(de)) throw invalido("Un gasto pagado no se modifica.");
  else if (!puede("gasto")) throw noPermitido();
}
