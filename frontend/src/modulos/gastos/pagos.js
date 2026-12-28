/**
 * Gastos · revisión, pago, confirmación y reclamo.
 */
import { B, O } from "../../enlaces.js";
import { api } from "../../api/index.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, L, S } from "../../base/estado.js";
import { bs, esc, nid } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { exige, puede } from "../../base/permisos.js";
import { A, F } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";
import { ACEPTA, LISTO, PAGABLE, adj, adjuntar, editable, hist, hoy, norma, suma, vigente } from "./comun.js";
import { revertir } from "./existencias.js";
import { imgQR } from "./qr.js";

F.anulargasto = id => {
  const g = G("gastos", id);
  if (!editable(g)) {
    aviso("Un gasto pagado no se anula.", 1);
    return;
  }
  return {
    titulo: "Anular " + g.codigo,
    boton: "Anular",
    hecho: "Registro anulado",
    intro: "<p>Queda en el historial y las existencias vuelven a su valor anterior.</p>",
    campos: [{ k: "motivo", l: "Motivo", t: "area", req: 1 }],
    async guardar(v) {
      const c = G("gastos", id);
      if (!editable(c)) return "Ya fue pagado.";
      if (c.creadoPor !== S.uid && !puede("pagar")) return "Sólo puede anularlo quien lo registró o la oficina.";
      await revertir(c);
      await guardar(
        "gastos",
        {
          ...c,
          estado: "ANULADO",
          anulado: { por: S.uid, fecha: hoy(), motivo: v.motivo },
          historial: hist(c, "Anulado", v.motivo),
        },
        v.motivo
      );
    },
  };
};

export function alertas(g) {
  const o = [],
    q = G("qrs", g.qrId);
  if (q) {
    const mismo = x => x.id === q.id || (q.huella && x.huella === q.huella);
    if (!L("gastos").some(x => LISTO.includes(x.estado) && x.pago && x.pago.metodo === "QR" && mismo(G("qrs", x.qrId) || {})))
      o.push(`Primer pago a este QR. Confirme el titular por teléfono.`);
    if (!q.legible) o.push("El QR no se pudo leer al cargarlo.");
    if (!vigente(q)) o.push("El QR ya no está vigente. Pida uno nuevo.");
  }
  const hs = adj(g.proyectoId, g.id)
      .map(f => f.sha256)
      .filter(Boolean),
    r =
      hs.length &&
      L("fotos")
        .concat(L("documentos"))
        .find(f => f.ref !== g.id && hs.includes(f.sha256) && (x => x && x.estado !== "ANULADO")(G("gastos", f.ref)));
  if (r) o.push(`La misma imagen de respaldo está en ${G("gastos", r.ref).codigo}.`);
  if (!hs.length) o.push("Sin foto de respaldo.");
  for (const i of g.items || []) {
    const m = i.cod && !N.vacio(i.precio) && O.catalogo(1).find(c => c.cod === i.cod);
    if (m && m.precio > 0 && i.precio > m.precio * 1.2)
      o.push(`${i.desc}: ${Math.round((i.precio / m.precio - 1) * 100)} % sobre el precio del catálogo.`);
  }
  if (g.tipo === "TRANSPORTE" && g.momento === "ANTICIPO" && !g.entrega)
    o.push("Pago por adelantado: la carga todavía no fue entregada.");
  if (g.creadoPor === S.uid) o.push("Usted mismo registró este gasto.");
  return o;
}

F.pagar = lote => {
  if (!exige("pagar")) return;
  const ids = lote.split(","),
    gs = ids.map(i => G("gastos", i)).filter(g => g && PAGABLE.includes(g.estado));
  if (!gs.length) {
    aviso("Ese pago ya fue registrado.", 1);
    return;
  }
  if (gs.some(g => g.creadoPor === S.uid) && !S.owner) {
    aviso("Quien registra un gasto no puede pagarlo. Debe hacerlo otra persona de la oficina.", 1);
    return;
  }
  const q = G("qrs", gs[0].qrId),
    t = suma(gs),
    al = [...new Set(gs.flatMap(alertas))];
  setTimeout(B.pintar, 30);
  return {
    titulo: gs.length > 1 ? `Pagar ${gs.length} gastos` : `Pagar ${gs[0].codigo}`,
    boton: "Registrar pago y avisar",
    hecho: "Pago registrado. El instalador ya puede verlo.",
    valores: { fecha: hoy(), metodo: "QR" },
    intro: `<div class="pago"><div>${q ? imgQR(q) : ""}<div class="bots">${q ? `<button type="button" class="b chico" data-acc="bajarqr" data-args="${esc(q.id)}">Descargar QR</button>` : ""}</div></div><div><p class="monto">${bs(t)}</p><p><b>${esc(q ? q.titular : "Sin QR")}</b><br>${esc(q ? [q.banco, q.rol].filter(Boolean).join(" · ") : "")}</p><ol><li>Escanee el QR con la app de su banco.</li><li>Compruebe el titular y el monto.</li><li>Pague y guarde aquí el comprobante.</li></ol>${gs.length > 1 ? `<ul>${gs.map(g => `<li>${esc(g.codigo)}: ${bs(g.total)}</li>`).join("")}</ul>` : ""}</div></div>${al.length ? `<ul class="dudas">${al.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}`,
    campos: [
      { k: "metodo", l: "Medio de pago", t: "sel", req: 1, op: ["QR", "Transferencia", "Efectivo"] },
      { k: "fecha", l: "Fecha del pago", t: "date", req: 1 },
      { k: "trans", l: "Número de comprobante", req: 1 },
      { k: "monto", l: "Monto pagado", u: "Bs", t: "num", req: 1, ayuda: "Escríbalo como figura en el comprobante" },
      { k: "comp", l: "Comprobante del banco", t: "archivo", acepta: ACEPTA, req: 1, varios: 1 },
      { k: "tit", l: q ? `El banco mostró como titular a ${q.titular}` : "Verifiqué quién recibe el pago", t: "chk" },
      { k: "nota", l: "Mensaje para el instalador", t: "area" },
    ],
    async guardar(v) {
      if (!v.tit) return "Confirme el titular antes de registrar el pago.";
      if (Math.abs(v.monto - t) > 0.009)
        return `El monto debe ser ${bs(t)}. Si no corresponde, devuelva el gasto para corregirlo.`;
      if (v.fecha > hoy()) return "La fecha no puede ser futura.";
      if (v.metodo === "QR" && !vigente(q)) return "Ese QR ya no está vigente. Pida uno nuevo o use otro medio.";
      const rep = L("gastos").find(x => x.pago && norma(x.pago.trans) === norma(v.trans) && x.pago.metodo === v.metodo);
      if (rep) return `Ese comprobante ya se usó en ${rep.codigo}.`;
      if (navigator.onLine === false) return "Hace falta conexión para registrar un pago.";
      for (const g of gs) {
        const d = (await B.limite(api.registros.leer("gastos", g.id), 12000)) || g;
        if (!PAGABLE.includes(d.estado) || Math.abs(d.total - g.total) > 0.009 || d.qrId !== g.qrId)
          return `${g.codigo} cambió mientras lo revisaba. Cierre y vuelva a abrirlo.`;
      }
      const pid = gs[0].proyectoId,
        k = nid("PAG");
      await adjuntar(v.comp, pid, k, `Comprobante ${v.trans}`);
      for (const g of gs) {
        const c = G("gastos", g.id);
        await guardar(
          "gastos",
          {
            ...c,
            estado: "PAGADO",
            pago: {
              id: k,
              fecha: v.fecha,
              trans: v.trans,
              metodo: v.metodo,
              monto: g.total,
              lote: t,
              n: gs.length,
              nota: v.nota,
              por: S.uid,
              en: new Date().toISOString(),
            },
            reclamo: null,
            historial: hist(c, "Pagado", `${v.metodo} ${v.trans}`),
          },
          "Pago"
        );
      }
      if (q && q.uso === "UNICO" && v.metodo === "QR") await guardar("qrs", { ...q, usado: true, pred: false });
    },
  };
};

F.observargasto = id => {
  if (!exige("pagar")) return;
  const g = G("gastos", id);
  return {
    titulo: "Devolver " + g.codigo,
    boton: "Devolver al instalador",
    hecho: "Devuelto. El instalador verá el motivo.",
    campos: [{ k: "motivo", l: "¿Qué debe corregir?", t: "area", req: 1 }],
    async guardar(v) {
      const c = G("gastos", id);
      if (c.estado !== "ENVIADO") return "Este gasto ya cambió de estado.";
      await guardar(
        "gastos",
        {
          ...c,
          estado: "OBSERVADO",
          observado: { por: S.uid, fecha: hoy(), motivo: v.motivo },
          historial: hist(c, "Devuelto para corregir", v.motivo),
        },
        v.motivo
      );
    },
  };
};

A.confirmarpago = async id => {
  const g = G("gastos", id);
  if (g.estado !== "PAGADO") return;
  if (g.creadoPor !== S.uid && !S.owner) return aviso("Lo confirma quien registró el gasto.", 1);
  await guardar("gastos", {
    ...g,
    estado: "CONFIRMADO",
    confirmado: { por: S.uid, fecha: hoy() },
    historial: hist(g, "Pago recibido"),
  });
  aviso("Gracias por confirmar. Pago recibido.");
};

F.reclamo = id => ({
  titulo: "No veo el pago",
  boton: "Avisar a la oficina",
  hecho: "Avisamos a la oficina. Gracias por su paciencia.",
  campos: [{ k: "texto", l: "¿Qué pasó?", t: "area", req: 1, def: "El pago todavía no llegó a la cuenta." }],
  async guardar(v) {
    const g = G("gastos", id);
    if (g.estado !== "PAGADO") return "Este gasto ya cambió de estado.";
    await guardar("gastos", {
      ...g,
      estado: "RECLAMO",
      reclamo: { por: S.uid, fecha: hoy(), texto: v.texto },
      historial: hist(g, "Pago no recibido", v.texto),
    });
  },
});

F.aclarar = id => {
  if (!exige("pagar")) return;
  return {
    titulo: "Responder al instalador",
    boton: "Responder",
    intro: `<p>El pago ${esc(G("gastos", id).pago.trans)} queda como válido.</p>`,
    campos: [{ k: "nota", l: "Respuesta", t: "area", req: 1 }],
    async guardar(v) {
      const g = G("gastos", id);
      await guardar("gastos", {
        ...g,
        estado: "PAGADO",
        reclamo: null,
        pago: { ...g.pago, nota: v.nota },
        historial: hist(g, "Oficina respondió", v.nota),
      });
    },
  };
};
