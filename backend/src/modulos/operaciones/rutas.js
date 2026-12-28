/**
 * Operaciones que tocan varios registros y deben guardarse juntas o no guardarse.
 * Repetir el mismo envío no duplica nada: el teléfono puede reintentar sin saber si el anterior llegó.
 */
import { Router } from "express";
import { existenciasDe } from "@sc360/compartido/gastos.js";
import { NUCLEO } from "@sc360/compartido/nucleo.js";
import { aplicarRecepcion } from "@sc360/compartido/recepcion.js";
import { transaccion } from "../../bd/conexion.js";
import { invalido, noExiste, noPermitido } from "../../config/errores.js";
import { puede } from "../../middleware/sesion.js";
import * as repo from "../registros/repositorio.js";
import { guardarEn, terminar } from "../registros/servicio.js";

export const rutasOperaciones = Router();
const ID = /^[\w-]{4,60}$/;

rutasOperaciones.post("/recepcion", async (req, res) => {
  const { compraId, recepcion: r } = req.body || {}, u = req.usuario, hechos = []; // prettier-ignore
  if (!puede(u, "recepcion")) throw noPermitido();
  if (!r || !ID.test(r.id || "")) throw invalido("La recepción no es válida.");
  const compra = await transaccion(async c => {
    const antes = await repo.leer("compras", String(compraId), c, true); // bloqueada: dos recepciones a la vez se hacen en turno
    if (!antes || (u.proyectos && !u.proyectos.includes(antes.proyectoId))) throw noExiste("Esa orden de compra no existe.");
    if ((antes.recepciones || []).some(x => x.id === r.id)) return antes;
    let n;
    try {
      n = aplicarRecepcion(antes, r, { usuario: u.id, dia: NUCLEO.hoy() });
    } catch (e) {
      throw invalido(e.message);
    }
    const poner = async (col, d) => hechos.push(await guardarEn(c, col, d.id, d, u, "Recepción " + r.factura));
    await poner("compras", n.compra);
    for (const m of n.movimientos) await poner("movimientos", m);
    for (const e of n.equipos) await poner("equipos", e);
    return n.compra;
  });
  terminar(hechos, u);
  res.json({ compra });
});

/** Guarda una compra o un transporte y deja las existencias como corresponde; corregir o anular las ajusta. */
rutasOperaciones.post("/gasto", async (req, res) => {
  const { datos: d, motivo } = req.body || {}, u = req.usuario, hechos = []; // prettier-ignore
  if (!puede(u, "gasto")) throw noPermitido();
  if (!d || !ID.test(d.id || "") || !["COMPRA", "TRANSPORTE"].includes(d.tipo)) throw invalido("El gasto no es válido.");
  const gasto = await transaccion(async c => {
    const h = await guardarEn(c, "gastos", d.id, d, u, motivo);
    hechos.push(h);
    const g = h.ahora, debe = existenciasDe(g), hay = {}; // prettier-ignore
    const previos = (await c.query("SELECT datos FROM obra.movimientos WHERE datos ->> 'ref' = $1", [g.id])).rows;
    for (const { datos: m } of previos) {
      const k = m.cod + "|" + (m.destino || "");
      hay[k] = NUCLEO.r2((hay[k] || 0) + m.cant);
    }
    let n = previos.length;
    for (const k of new Set([...Object.keys(debe), ...Object.keys(hay)])) {
      const cant = NUCLEO.r2((debe[k] || 0) - (hay[k] || 0));
      if (!cant) continue;
      const [cod, destino] = k.split("|"), id = `MOV-${g.id}-${++n}`; // prettier-ignore
      const m = { id, cod, cant, destino, motivo: hay[k] ? `Corrección de ${g.codigo}` : `${g.tipoDoc || "Compra"} ${g.doc || ""}`.trim(), ref: g.id, fecha: NUCLEO.hoy() }; // prettier-ignore
      hechos.push(await guardarEn(c, "movimientos", id, m, u, motivo));
    }
    return g;
  });
  terminar(hechos, u);
  res.json({ gasto });
});
