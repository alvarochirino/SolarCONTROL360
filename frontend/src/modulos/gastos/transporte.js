/**
 * Gastos · orden de transporte y entrega.
 */
import { O } from "../../enlaces.js";
import { G, L } from "../../base/estado.js";
import { bs, esc, nid, num } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { exige } from "../../base/permisos.js";
import { F } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";
import {
  ACEPTA,
  LISTO,
  abierto,
  adjuntar,
  codigo,
  editable,
  hist,
  hoy,
  lista,
  norma,
  r2,
  renglones,
  valItems,
  yo,
} from "./comun.js";
import { camposQR, registrarQR } from "./qr.js";

/* ---------- 3. transporte ---------- */
export const direc = p => [p.direccion, p.municipio].filter(Boolean).join(", ");

export const ruta = g => {
  const p = G("proyectos", g.proyectoId) || {},
    d = g.destinoT === direc(p) && p.lat ? `${+p.lat},${+p.lon}` : g.destinoT,
    o = g.origenT === direc(p) && p.lat ? `${+p.lat},${+p.lon}` : g.origenT;
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(o)}&destination=${encodeURIComponent(d)}&travelmode=driving`;
};

F.transporte = (pid, id) => {
  const g = id ? G("gastos", id) : null,
    p = G("proyectos", pid);
  if (!abierto(pid)) return;
  if (g && !editable(g)) {
    aviso("Este transporte ya fue pagado y no se puede cambiar.", 1);
    return;
  }
  return {
    titulo: g ? "Corregir transporte" : "Orden de transporte",
    boton: g ? "Guardar" : "Crear orden",
    valores: g
      ? { ...g, items: valItems(g), respaldo: null }
      : { origenT: O.cfg().direccion, destinoT: direc(p), fecha: hoy(), viaje: "Ida", momento: "ENTREGA", quien: "DIRECTO" },
    intro: `<div class="guia"><img src="/img/guia.jpg" alt=""><div><b>Carga segura</b><p>Paneles de canto, protegidos y amarrados. Inversor y baterías en su caja, sin peso encima.</p></div></div>${g && g.observado ? `<p class="alerta">La oficina pidió corregir: ${esc(g.observado.motivo)}</p>` : ""}`,
    campos: [
      { k: "items", t: "items", l: "Qué se transporta", req: 1, lista: lista() },
      { t: "titulo", l: "Ruta" },
      { k: "origenT", l: "Desde", req: 1, ancho: 1 },
      { k: "destinoT", l: "Hasta", req: 1, ancho: 1 },
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "hora", l: "Hora de salida", t: "time" },
      { k: "viaje", l: "Recorrido", t: "sel", op: ["Ida", "Ida y vuelta"], req: 1 },
      { k: "km", l: "Distancia total", u: "km", t: "num", ayuda: "Puede completarla al entregar" },
      { t: "titulo", l: "Transportista" },
      {
        k: "proveedor",
        l: "Nombre o empresa",
        req: 1,
        lista: [
          ...new Set(
            L("gastos")
              .filter(x => x.tipo === "TRANSPORTE" && x.proveedor)
              .map(x => x.proveedor)
          ),
        ],
      },
      { k: "tel", l: "Teléfono", t: "tel" },
      { k: "vehiculo", l: "Vehículo", ayuda: "Camioneta, camión, taxi" },
      { k: "placa", l: "Placa" },
      { t: "titulo", l: "Costo" },
      { k: "flete", l: "Flete acordado", u: "Bs", t: "num", req: 1 },
      { k: "extra", l: "Peajes, carga y descarga", u: "Bs", t: "num" },
      {
        k: "momento",
        l: "¿Cuándo se paga?",
        t: "sel",
        req: 1,
        op: [
          ["ENTREGA", "Al entregar la carga"],
          ["ANTICIPO", "Por adelantado"],
        ],
      },
      {
        k: "quien",
        l: "¿Quién paga?",
        t: "sel",
        req: 1,
        op: [
          ["DIRECTO", "Páguenle al transportista"],
          ["REPOSICION", "Pago yo: solicito la reposición"],
        ],
      },
      ...camposQR(pid, g),
      { k: "respaldo", l: "Foto de la carga o de la cotización", t: "archivo", acepta: ACEPTA, varios: 1 },
      { k: "obs", l: "Comentario", t: "area" },
    ],
    async guardar(v) {
      const it = renglones(v.items);
      if (typeof it === "string") return it;
      if (!(v.flete > 0)) return "El flete debe ser mayor que cero.";
      if (v.extra < 0 || v.km < 0) return "No se admiten valores negativos.";
      if (norma(v.origenT) === norma(v.destinoT)) return "El origen y el destino son iguales.";
      if (g && !editable(g)) return "Este transporte ya fue pagado.";
      const k = id || nid("GAS"),
        qrId =
          v.qr === "NUEVO"
            ? (await registrarQR(pid, v, { rol: v.quien === "DIRECTO" ? "Transportista" : "Instalador" })).id
            : v.qr,
        ant = v.momento === "ANTICIPO";
      await adjuntar(v.respaldo, pid, k, "Transporte de " + v.proveedor);
      await guardar("gastos", {
        ...(g || { id: k, proyectoId: pid, tipo: "TRANSPORTE", codigo: codigo(pid, k) }),
        items: it,
        origenT: v.origenT,
        destinoT: v.destinoT,
        fecha: v.fecha,
        hora: v.hora,
        viaje: v.viaje,
        km: v.km,
        proveedor: v.proveedor,
        tel: v.tel,
        vehiculo: v.vehiculo,
        placa: v.placa,
        flete: v.flete,
        extra: v.extra || 0,
        total: g && g.entrega && g.flete === v.flete && g.extra === (v.extra || 0) ? g.total : r2(v.flete + (v.extra || 0)),
        momento: v.momento,
        quien: v.quien,
        qrId,
        obs: v.obs,
        observado: null,
        estado: ant || (g && g.entrega) ? "ENVIADO" : "ORDEN",
        historial: hist(g || {}, g ? "Orden corregida" : ant ? "Orden creada, pago por adelantado" : "Orden creada"),
      });
    },
  };
};

F.entrega = id => {
  const g = G("gastos", id),
    e = g.entrega || {},
    fijo = LISTO.includes(g.estado) || g.estado === "RECLAMO";
  if (!exige("gasto")) return;
  return {
    titulo: "Registrar entrega",
    boton: g.momento === "ENTREGA" ? "Entregado: enviar a pago" : "Registrar entrega",
    valores: {
      fecha: hoy(),
      hora: new Date().toTimeString().slice(0, 5),
      recibio: yo(),
      km: g.km,
      total: g.total,
      estado: "Completa y sin daños",
      ...e,
    },
    intro: `<p>Cuente la carga y revise los embalajes antes de firmar.</p><ul>${g.items.map(i => `<li>${esc(i.desc)}: ${num(i.cant)} ${esc(i.u)}</li>`).join("")}</ul>`,
    campos: [
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "hora", l: "Hora", t: "time", req: 1 },
      { k: "doc", l: "Número de recibo o nota", req: 1 },
      { k: "recibio", l: "Quién recibió", req: 1, lista: L("personal").map(p => p.nombre) },
      { k: "estado", l: "¿Cómo llegó la carga?", t: "sel", req: 1, op: ["Completa y sin daños", "Con faltantes o daños"] },
      { k: "detalle", l: "¿Qué faltó o se dañó?", t: "area", req: 1, si: ["estado", "Con faltantes o daños"] },
      { k: "km", l: "Distancia recorrida", u: "km", t: "num" },
      ...(fijo || g.momento === "ANTICIPO"
        ? []
        : [
            { k: "total", l: "Costo final", u: "Bs", t: "num", req: 1, ayuda: `Acordado: ${bs(r2(g.flete + g.extra))}` },
            { k: "motivo", l: "Motivo si el costo cambió" },
          ]),
      {
        k: "respaldo",
        l: "Foto del recibo y de la carga entregada",
        t: "archivo",
        acepta: ACEPTA,
        varios: 1,
        req: g.entrega ? 0 : 1,
      },
    ],
    async guardar(v) {
      const c = G("gastos", id),
        ac0 = r2(c.flete + c.extra);
      if (v.km < 0) return "La distancia no puede ser negativa.";
      if (v.total !== undefined && !(v.total > 0)) return "El costo debe ser mayor que cero.";
      if (v.total !== undefined && Math.abs(v.total - ac0) > 0.009 && !v.motivo)
        return `El costo acordado era ${bs(ac0)}. Explique por qué cambió.`;
      const rep = L("gastos").find(
        x =>
          x.id !== id &&
          x.estado !== "ANULADO" &&
          x.entrega &&
          norma(x.proveedor) === norma(c.proveedor) &&
          norma(x.entrega.doc) === norma(v.doc)
      );
      if (rep) return `Ese recibo ya se registró en ${rep.codigo}.`;
      await adjuntar(v.respaldo, c.proyectoId, id, `Entrega ${v.doc} · ${c.proveedor}`);
      if (v.estado.startsWith("Con") && !(c.entrega && c.entrega.detalle === v.detalle))
        await guardar("observaciones", {
          id: nid("OBS"),
          proyectoId: c.proyectoId,
          texto: `Transporte ${c.codigo}: ${v.detalle}`,
          origen: "Instalador",
          informo: v.recibio,
          responsable: (G("proyectos", c.proyectoId) || {}).supervisor || "",
          limite: "",
          estado: "Abierta",
          fecha: hoy(),
        });
      const pasa = c.momento === "ENTREGA" && ["ORDEN", "OBSERVADO", "ENVIADO"].includes(c.estado);
      await guardar("gastos", {
        ...c,
        km: v.km,
        total: v.total !== undefined && pasa ? r2(v.total) : c.total,
        entrega: {
          fecha: v.fecha,
          hora: v.hora,
          doc: v.doc,
          recibio: v.recibio,
          estado: v.estado,
          detalle: v.estado.startsWith("Con") ? v.detalle : "",
          motivo: v.motivo || "",
        },
        observado: pasa ? null : c.observado || null,
        estado: pasa ? "ENVIADO" : c.estado,
        historial: hist(c, pasa ? "Entregado y enviado a pago" : "Entrega registrada"),
      });
    },
  };
};
