/**
 * Gastos · compra y uso de materiales.
 */
import { O } from "../../enlaces.js";
import { faltaAutorizar, usadoDe } from "@sc360/compartido/gastos.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De, G, L, S } from "../../base/estado.js";
import { bs, esc, nid, num } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { F } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";
import { ACEPTA, abierto, adjuntar, codigo, editable, hist, hoy, lista, norma, r2, renglones, valItems } from "./comun.js";
import { mueve, revertir, usos } from "./existencias.js";
import { QUIEN, camposQR, elegirQR } from "./qr.js";

/* ---------- 1. compra de material ---------- */
F.gasto = (pid, id) => {
  const g = id ? G("gastos", id) : null;
  if (!abierto(pid)) return;
  if (g && !editable(g)) {
    aviso("Este gasto ya fue pagado y no se puede cambiar.", 1);
    return;
  }
  const oc = De("compras", pid).filter(c => !c.rechazada && c.paso >= 5),
    pe = De("pedidos", pid).filter(p => (p.estado === "TECNICO" && p.creadoPor === S.uid) || (g && g.pedidoId === p.id));
  return {
    titulo: g ? "Corregir compra" : "Registrar compra",
    boton: "Enviar a la oficina",
    hecho: "Enviado. La oficina ya puede verlo. Muchas gracias.",
    valores: g
      ? { ...g, items: valItems(g), qr: undefined, respaldo: null }
      : { fecha: hoy(), destino: "OBRA", quien: "REPOSICION", tipoDoc: "Factura" },
    intro: g && g.observado ? `<p class="alerta">La oficina pidió corregir: ${esc(g.observado.motivo)}</p>` : "",
    campos: [
      { k: "items", t: "items", l: "Qué se compró", req: 1, lista: lista(), precio: 1 },
      { k: "total", l: "Total pagado o por pagar", u: "Bs", t: "num", ayuda: "Vacío: se suma de los precios" },
      {
        k: "proveedor",
        l: "Proveedor",
        req: 1,
        lista: [
          ...new Set(
            L("gastos")
              .map(x => x.proveedor)
              .filter(Boolean)
          ),
        ],
      },
      { k: "tipoDoc", l: "Respaldo", t: "sel", req: 1, op: ["Factura", "Recibo", "Nota de entrega", "Nota de venta"] },
      { k: "doc", l: "Número del respaldo", req: 1 },
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      {
        k: "respaldo",
        l: "Foto del respaldo",
        t: "archivo",
        acepta: ACEPTA,
        varios: 1,
        req: g ? 0 : 1,
        ayuda: "Que se lean el número, la fecha y el monto",
      },
      {
        k: "destino",
        l: "¿Dónde quedó el material?",
        t: "sel",
        req: 1,
        op: [
          ["OBRA", "En esta obra"],
          ["ALMACEN", "En el almacén"],
        ],
      },
      ...(oc.length
        ? [
            {
              k: "compraId",
              l: "¿Es de una orden de compra?",
              t: "sel",
              op: oc.map(c => [c.id, `${c.codigo} · ${c.proveedor}`]),
              ayuda: "Si la elige, el ingreso se registra en Recibir materiales y aquí sólo el pago",
            },
          ]
        : []),
      ...(pe.length
        ? [
            {
              k: "pedidoId",
              l: "¿Es de un pedido autorizado?",
              t: "sel",
              op: pe.map(p => [p.id, `${p.codigo} · hasta ${bs((p.respuesta || {}).tope)}`]),
            },
          ]
        : []),
      { k: "quien", l: "¿Quién pagó?", t: "sel", req: 1, ancho: 1, op: QUIEN },
      ...camposQR(pid, g),
      { k: "obs", l: "Comentario", t: "area" },
    ],
    async guardar(v) {
      const it = renglones(v.items);
      if (typeof it === "string") return it;
      const cp = it.every(i => i.precio !== null),
        sm = r2(it.reduce((a, i) => a + i.cant * (i.precio || 0), 0));
      if (N.vacio(v.total)) {
        if (!cp) return "Escriba el total, o el precio de cada material.";
        v.total = sm;
      }
      if (!(v.total > 0)) return "El total debe ser mayor que cero.";
      if (cp && sm && Math.abs(sm - v.total) > 0.5)
        return `Los precios suman ${bs(sm)} y el total dice ${bs(v.total)}. Revise cuál corresponde.`;
      if (v.fecha > hoy()) return "La fecha del respaldo no puede ser futura.";
      if (S.rol === "TECNICO") {
        const falta = faltaAutorizar(
          { tipo: "COMPRA", proyectoId: pid, total: r2(v.total), compraId: v.compraId, pedidoId: v.pedidoId },
          {
            directa: O.cfg().compraDirecta,
            pedido: G("pedidos", v.pedidoId),
            compra: G("compras", v.compraId),
            usado: usadoDe(v.pedidoId, L("gastos"), id),
          }
        );
        if (falta) return falta;
      }
      const rep = L("gastos").find(
        x => x.id !== id && x.estado !== "ANULADO" && norma(x.proveedor) === norma(v.proveedor) && norma(x.doc) === norma(v.doc)
      );
      if (rep) return `Ese respaldo ya se registró en ${rep.codigo}.`;
      if (g && !editable(g)) return "Este gasto ya fue pagado.";
      const k = id || nid("GAS"),
        qrId = await elegirQR(pid, v),
        n = {
          ...(g || { id: k, proyectoId: pid, tipo: "COMPRA", codigo: codigo(pid, k) }),
          items: it,
          total: r2(v.total),
          proveedor: v.proveedor,
          tipoDoc: v.tipoDoc,
          doc: v.doc,
          fecha: v.fecha,
          destino: v.destino,
          compraId: v.compraId || "",
          pedidoId: v.pedidoId || "",
          quien: v.quien,
          qrId,
          obs: v.obs,
          estado: "ENVIADO",
          observado: null,
          historial: hist(g || {}, g ? "Corregido y enviado" : "Enviado a la oficina"),
        };
      await adjuntar(v.respaldo, pid, k, `${v.tipoDoc} ${v.doc} · ${v.proveedor}`);
      if (g) await revertir(g);
      await guardar("gastos", n);
      if (!n.compraId)
        for (const i of it) if (i.cod) await mueve(n, i, i.cant, v.destino === "OBRA" ? pid : "", `${v.tipoDoc} ${v.doc}`);
    },
  };
};

/* ---------- 2. material usado ---------- */
F.uso = (pid, id) => {
  const g = id ? G("gastos", id) : null;
  if (!abierto(pid)) return;
  return {
    titulo: g ? "Corregir material usado" : "Registrar material usado",
    boton: "Registrar",
    valores: g ? { ...g, items: valItems(g), respaldo: null } : { fecha: hoy(), origen: "ALMACEN" },
    intro: "<p>Este registro actualiza las existencias. No genera un pago.</p>",
    campos: [
      { k: "items", t: "items", l: "Qué se usó", req: 1, lista: lista() },
      {
        k: "origen",
        l: "¿De dónde salió?",
        t: "sel",
        req: 1,
        op: [
          ["ALMACEN", "Me lo entregó el almacén"],
          ["OBRA", "Ya estaba en la obra"],
        ],
      },
      { k: "etapa", l: "¿En qué etapa?", t: "sel", op: T.HITOS.filter(h => h.n >= 7 && h.n <= 24).map(h => [h.n, h.nombre]) },
      { k: "doc", l: "Número de la nota de entrega" },
      { k: "entrego", l: "Quién lo entregó", lista: L("personal").map(p => p.nombre) },
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "respaldo", l: "Foto de la nota de entrega o del material", t: "archivo", acepta: ACEPTA, varios: 1, req: g ? 0 : 1 },
      { k: "obs", l: "Comentario", t: "area" },
    ],
    async guardar(v) {
      const it = renglones(v.items, 1);
      if (typeof it === "string") return it;
      const st = O.stock(),
        us = usos(pid),
        pre = {},
        t = {};
      if (g) for (const i of g.items) pre[i.cod] = (pre[i.cod] || 0) + i.cant;
      it.forEach(i => (t[i.cod] = (t[i.cod] || 0) + i.cant));
      for (const c in t) {
        const i = it.find(q => q.cod === c),
          u = us[c] || { rec: 0, uso: 0 },
          dev = pre[c] || 0,
          h =
            v.origen === "ALMACEN"
              ? (st[c] || 0) + (g && g.origen === "ALMACEN" ? dev : 0)
              : u.rec - u.uso + (g && g.origen === "OBRA" ? dev : 0);
        if (t[c] > h + 0.001)
          return `${i.desc}: ${v.origen === "ALMACEN" ? "en almacén" : "en la obra"} figuran ${num(Math.max(0, h))} ${i.u}. Si recibió más, regístrelo primero.`;
      }
      const k = id || nid("GAS"),
        n = {
          ...(g || { id: k, proyectoId: pid, tipo: "USO", codigo: codigo(pid, k) }),
          items: it,
          total: 0,
          origen: v.origen,
          etapa: v.etapa ? +v.etapa : null,
          doc: v.doc,
          entrego: v.entrego,
          fecha: v.fecha,
          obs: v.obs,
          estado: "REGISTRADO",
          historial: hist(g || {}, g ? "Corregido" : "Registrado"),
        };
      await adjuntar(v.respaldo, pid, k, "Nota de entrega " + (v.doc || ""));
      if (g) await revertir(g);
      await guardar("gastos", n);
      if (v.origen === "ALMACEN")
        for (const i of it) {
          await mueve(n, i, -i.cant, "", "Entrega a " + n.codigo);
          await mueve(n, i, i.cant, pid, "Entrega a " + n.codigo);
        }
    },
  };
};
