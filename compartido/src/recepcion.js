/**
 * Recepción de una orden de compra: qué cambia en la orden, en las existencias y en los equipos.
 * La pantalla la usa para mostrar el resultado al instante y el servidor para guardarlo, todo junto.
 */
import { NUCLEO as N } from "./nucleo.js";

const TIPOS = {
  "EQ-01": "Panel solar",
  "EQ-02": "Inversor",
  "EQ-03": "Inversor",
  "EQ-04": "Inversor",
  "EQ-05": "Batería",
  "EQ-08": "Medidor",
  "EQ-09": "Sistema de monitoreo",
  "EQ-10": "Sistema de monitoreo",
};
export const tipoEq = cod => TIPOS[cod] || "Equipo auxiliar";

/** Renglones de la orden que todavía se esperan; «i» es su posición en la orden. */
export const porRecibir = compra =>
  compra.items.map((x, i) => ({ ...x, i, pend: N.r2(x.cant - (x.ok || 0)) })).filter(x => x.pend > 0);

const numero = v => (v === undefined || v === null || v === "" ? 0 : Number(v));

/**
 * r: { id, proveedor, factura, fecha, hora, responsable, resultado, obs, items: [{ i, ok, mal, marca, modelo, series }] }
 * Devuelve { compra, movimientos, equipos }. Lanza un Error con el motivo si no se puede registrar.
 * Los identificadores salen de la recepción: repetir el envío no duplica nada.
 */
export function aplicarRecepcion(compra, r, { usuario, dia }) {
  const no = m => {
    throw new Error(m);
  };
  if (compra.rechazada) no("La orden de compra fue anulada.");
  if (![5, 6].includes(compra.paso)) no("Esa orden ya no espera materiales.");
  for (const [k, t] of [
    ["factura", "la factura o documento"],
    ["proveedor", "el proveedor"],
    ["responsable", "quién recibió"],
    ["fecha", "la fecha"],
  ])
    // prettier-ignore
    if (!r[k]) no(`Falta ${t}.`);
  if (!["Aceptación total", "Aceptación parcial", "Rechazo"].includes(r.resultado)) no("Falta el resultado de la recepción.");
  const rechazo = r.resultado === "Rechazo",
    dados = new Map((r.items || []).map(x => [Number(x.i), x])),
    items = [],
    movimientos = [],
    equipos = [],
    vistas = new Set();
  for (const x of porRecibir(compra)) {
    const v = dados.get(x.i) || {},
      ok = rechazo ? 0 : numero(v.ok),
      mal = numero(v.mal),
      series = [...new Set((v.series || []).map(s => String(s).trim()).filter(Boolean))];
    if (!(ok >= 0) || !(mal >= 0)) no("No se admiten cantidades negativas.");
    if (ok > x.pend)
      no(
        `${x.desc}: se recibió más de lo que falta (${x.pend} ${x.u || ""}). Si otra persona ya registró una parte, descuéntela.`
      );
    if (series.length > ok) no(`${x.desc}: hay más series que unidades.`);
    for (const s of series) {
      if (vistas.has(s)) no(`La serie ${s} está repetida.`);
      vistas.add(s);
    }
    const marca = v.marca || x.marca || "",
      modelo = v.modelo || x.modelo || "";
    items.push({
      cod: x.cod, desc: x.desc, u: x.u, sol: x.pend, ok, mal, falta: N.r2(x.pend - ok), precio: x.precio, marca, modelo, series,
    }); // prettier-ignore
    if (ok)
      movimientos.push({
        id: `MOV-${r.id}-${x.i}`,
        cod: x.cod,
        cant: ok,
        destino: compra.proyectoId,
        motivo: "Recepción " + r.factura,
        ref: r.id,
        fecha: dia,
      });
    series.forEach((serie, k) =>
      equipos.push({
        id: `EQP-${r.id}-${x.i}-${k}`,
        proyectoId: compra.proyectoId,
        tipo: tipoEq(x.cod),
        marca,
        modelo,
        serie,
        proveedor: r.proveedor,
        fechaRec: r.fecha,
        estado: "Recibido",
        historial: [{ f: dia, t: "Recibido con " + r.factura, por: usuario }],
      })
    );
  }
  const dif = items.some(i => i.mal || i.falta);
  if (r.resultado === "Aceptación total" && dif) no("Hay diferencias: corresponde aceptación parcial.");
  if (dif && !r.obs) no("Describa las diferencias.");
  if (!rechazo && !items.some(i => i.ok || i.mal)) no("Indique cuánto recibió.");
  const suma = porRecibir(compra).map((x, k) => [x.i, items[k]]),
    porI = new Map(suma),
    nuevos = compra.items.map((y, i) => {
      const q = porI.get(i);
      return q ? { ...y, ok: N.r2((y.ok || 0) + q.ok), mal: N.r2((y.mal || 0) + q.mal) } : y;
    }),
    paso = nuevos.every(y => (y.ok || 0) >= y.cant) ? 7 : 6;
  return {
    compra: {
      ...compra,
      items: nuevos,
      paso,
      recepciones: [
        ...(compra.recepciones || []),
        {
          id: r.id, proveedor: r.proveedor, factura: r.factura, fecha: r.fecha, hora: r.hora || "", responsable: r.responsable,
          resultado: r.resultado, obs: r.obs || "", por: usuario, items,
        }, // prettier-ignore
      ],
      historial: [...(compra.historial || []), { paso, por: usuario, fecha: dia, nota: r.resultado }],
    },
    movimientos,
    equipos,
  };
}
