/**
 * Formularios · pedidos de material desde la obra y su respuesta.
 */
import { pedidoAbierto } from "@sc360/compartido/gastos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { subirFotos } from "../base/archivos.js";
import { De, G, S } from "../base/estado.js";
import { bs, esc, f10, nid, num } from "../base/formato.js";
import { aviso } from "../base/interfaz.js";
import { exige } from "../base/permisos.js";
import { A, F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { quien } from "../base/usuarios.js";
import { lista, renglones } from "../modulos/gastos/comun.js";
import { catalogo, stock } from "../servicios/almacen.js";
import { hoy } from "../servicios/fechas.js";

F.pedido = pid => {
  if (!exige("pedido")) return;
  return {
    titulo: "Pedir material",
    boton: "Enviar pedido",
    hecho: "Pedido enviado. Le responderán aquí mismo.",
    campos: [
      { k: "items", t: "items", l: "Qué falta", req: 1, lista: lista() },
      { k: "motivo", l: "¿Para qué lo necesita?", t: "area", req: 1 },
      { k: "para", l: "¿Para cuándo?", t: "date" },
      { k: "fotos", l: "Fotografía", t: "fotos" },
    ],
    async guardar(v) {
      const it = renglones(v.items);
      if (typeof it === "string") return it;
      const id = nid("PED");
      await subirFotos(v.fotos, { proyectoId: pid, cat: "MATERIALES", ref: id, desc: "Pedido: " + v.motivo.slice(0, 60) });
      await guardar("pedidos", {
        id,
        proyectoId: pid,
        codigo: `${G("proyectos", pid).codigo}/P${De("pedidos", pid).length + 1}-${id.slice(-2)}`,
        items: it.map(({ cod, desc, cant, u, spec }) => ({ cod, desc, cant, u, spec })),
        motivo: v.motivo,
        para: v.para || "",
        estado: "PENDIENTE",
        fecha: hoy(),
      });
    },
  };
};

F.responderpedido = id => {
  if (!exige("compra_crear")) return;
  const p = G("pedidos", id),
    st = stock(),
    q = p.respuesta || {};
  return {
    titulo: "Responder " + p.codigo,
    boton: "Responder y avisar",
    hecho: "Respuesta guardada. El técnico ya puede verla.",
    valores: { estado: p.estado === "PENDIENTE" ? "" : p.estado, tope: q.tope, nota: q.nota },
    intro: `<p>${esc(p.motivo)}</p><ul>${p.items.map(i => `<li>${esc(i.desc)}: ${num(i.cant)} ${esc(i.u)}${i.cod ? ` · en almacén ${num(Math.max(0, st[i.cod] || 0))}` : ""}</li>`).join("")}</ul>`,
    campos: [
      {
        k: "estado",
        l: "¿De dónde sale?",
        t: "sel",
        req: 1,
        op: [
          ["ALMACEN", "Lo entrega el almacén"],
          ...(p.compraId ? [] : [["OFICINA", "Lo compra la oficina"]]),
          ["TECNICO", "Lo compra el técnico, con un monto máximo"],
          ["RECHAZADO", "No se aprueba"],
        ],
      },
      { k: "tope", l: "Monto máximo autorizado", u: "Bs", t: "num", req: 1, si: ["estado", "TECNICO"] },
      { k: "nota", l: "Mensaje para el técnico", t: "area" },
    ],
    async guardar(v) {
      const a = G("pedidos", id);
      if (!pedidoAbierto(a)) return "Ese pedido ya terminó.";
      if (v.estado === "TECNICO" && !(v.tope > 0)) return "El monto máximo debe ser mayor que cero.";
      if (v.estado === "RECHAZADO" && !v.nota) return "Explique por qué no se aprueba.";
      let compraId = a.compraId || "";
      if (v.estado === "OFICINA") {
        // La compra sigue su camino normal: revisión, aprobación, cotización y orden.
        const cat = catalogo(),
          pid = a.proyectoId;
        compraId = nid("CMP");
        await guardar("compras", {
          id: compraId,
          codigo: `${G("proyectos", pid).codigo}/C${De("compras", pid).length + 1}`,
          proyectoId: pid,
          pedidoId: id,
          items: a.items.map(i => ({
            ...i,
            precio: (cat.find(m => m.cod === i.cod) || {}).precio ?? null,
            ok: 0,
            mal: 0,
          })),
          paso: 1,
          nota: `Pedido ${a.codigo}: ${a.motivo}`,
          necesaria: a.para || "",
          historial: [{ paso: 1, por: S.uid, fecha: hoy() }],
          recepciones: [],
        });
      }
      await guardar("pedidos", {
        ...a,
        estado: v.estado,
        compraId,
        respuesta: { por: S.uid, fecha: hoy(), nota: v.nota || "", ...(v.estado === "TECNICO" ? { tope: N.r2(v.tope) } : {}) },
      });
    },
  };
};

A.pedidoatendido = async id => {
  await guardar("pedidos", { ...G("pedidos", id), estado: "ATENDIDO", atendido: { por: S.uid, fecha: hoy() } });
  aviso("Pedido terminado");
};

A.anularpedido = async id => {
  await guardar("pedidos", { ...G("pedidos", id), estado: "ANULADO" });
  aviso("Pedido anulado");
};

/** Texto de un pedido, común a la consola y a la app de campo. */
export const textoPedido = p =>
  `<p>${esc(p.motivo)}${p.para ? ` · para el ${f10(p.para)}` : ""}<br><small>${f10(p.fecha)} · ${esc(quien(p.creadoPor))}</small></p><ul>${p.items.map(i => `<li>${esc(i.desc)}: ${num(i.cant)} ${esc(i.u)}</li>`).join("")}</ul>${p.respuesta ? `<p><b>Respuesta:</b> ${p.respuesta.tope ? `hasta ${bs(p.respuesta.tope)}. ` : ""}${esc(p.respuesta.nota || "")} <small>${f10(p.respuesta.fecha)} · ${esc(quien(p.respuesta.por))}</small></p>` : ""}`;
