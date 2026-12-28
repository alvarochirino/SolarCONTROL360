/**
 * Pantalla · inicio.
 */
import { GASTOS, O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De, L, S } from "../../base/estado.js";
import { esc, f10 } from "../../base/formato.js";
import { puede } from "../../base/permisos.js";
import { acc, boton, h, modulo, sec, vac } from "../componentes.js";
import { actual } from "../navegacion.js";
import { V } from "../registroVistas.js";

export const pendientes = x => {
  const o = [],
    p = x.p.id;
  for (const k of T.HITOS) {
    const d = x.hitos.get(k.n) || {};
    if (d.estado === "CONCLUIDO") o.push([`Hito ${k.n} concluido, falta validar`, `p-${p}-avance`]);
    else if (d.prog && d.prog < h() && d.estado !== "VALIDADO")
      o.push([`Hito ${k.n} atrasado desde el ${f10(d.prog)}`, `p-${p}-avance`]);
  }
  if (x.ext && x.ext.propuesta && !x.ext.validado) o.push(["Datos del PDF sin validar", `p-${p}-documento`]);
  const t = (x.insp || {}).techo;
  if (t && t.dictamen && !N.techoHabilita(t)) o.push(["Techo sin habilitar", `p-${p}-inspeccion`, 1]);
  De("incidentes", p)
    .filter(i => i.estado !== "Resuelto" && ["Alta", "Crítica"].includes(i.severidad))
    .forEach(i => o.push([`${i.clase}, severidad ${i.severidad.toLowerCase()}`, `p-${p}-seguridad`, 1]));
  x.compras
    .filter(c => !c.rechazada && c.entrega && c.paso < 7 && c.entrega < h())
    .forEach(c => o.push([`Entrega vencida: ${c.codigo}`, `p-${p}-compras`]));
  if (puede("compra_crear"))
    De("pedidos", p)
      .filter(q => q.estado === "PENDIENTE")
      .forEach(q => o.push([`Pedido de material por responder: ${q.codigo}`, `p-${p}-compras`]));
  x.cambios
    .filter(c => !c.rechazado && c.paso < 6)
    .forEach(c => o.push([`Orden de cambio por aprobar: ${c.codigo}`, `p-${p}-cambios`]));
  De("herramientas", p)
    .filter(q => !q.devuelta && q.prevista && q.prevista < h())
    .forEach(q => o.push([`Herramienta sin devolver: ${q.nombre}`, `p-${p}-cuadrilla`]));
  De("preventivos", p)
    .filter(q => q.estado !== "Corregido" && q.limite && q.limite < h())
    .forEach(q => o.push([`Corrección vencida: ${q.tipo}`, `p-${p}-danos`, 1]));
  L("entrada")
    .filter(e => e.id === x.p.clienteUid)
    .flatMap(e => e.mensajes || [])
    .filter(m => m.pid === p && !x.obs.some(q => q.texto === m.texto))
    .forEach(() => o.push(["Mensaje nuevo del cliente", `p-${p}-actas`]));
  o.push(...GASTOS.pendientes(p));
  return o;
};

V.inicio = () => {
  const ps = O.visibles(),
    p = ps.find(q => q.id === actual) || ps[0];
  if (!p)
    return `<section class="bienv"><div><h1>Todavía no hay proyectos</h1><p>Crear el primero, traer los que ya existen en ASMS o cargar el proyecto de demostración para recorrer el flujo completo.</p><div class="bots">${boton("Nuevo proyecto", "proyecto", [], "pri", "proyectos")}${boton("Traer desde ASMS", "asms", [], "", "proyectos")}${S.owner ? acc("Cargar demostración", "demo", []) : ""}</div>${S.rol === "CONSULTA" ? `<p class="nota">Esta cuenta no tiene perfil asignado. Código para el propietario: <code>${esc(S.uid)}</code></p>` : ""}</div>${modulo({ p: {}, hitos: new Map(), avance: 0 }, 0)}</section>`;
  const x = O.ctx(p.id),
    bt = [
      ["inspeccion", "Inspección de campo"],
      ["techo", "Auditoría de techo"],
      ["computo", "Cómputo de materiales"],
      ["avance", "Avance de obra"],
      ["seguridad", "Seguridad"],
      ["compras", "Recepción de materiales"],
      ["cambios", "Imprevistos"],
      ["actas", "Actas"],
    ];
  const al = ps.flatMap(q => pendientes(O.ctx(q.id)).map(a => [q, ...a])).sort((a, b) => (b[3] || 0) - (a[3] || 0));
  return `<section class="hero"><div class="txt"><label for="selp">Proyecto en curso</label><select id="selp">${ps.map(q => `<option value="${esc(q.id)}" ${q.id === p.id ? "selected" : ""}>${esc(q.codigo)} · ${esc(q.cliente)}</option>`).join("")}</select><p class="cifra">${x.avance}<small>%</small></p><p class="est">${esc(T.ESTADOS[x.estado - 1])}</p><p>${esc(p.direccion || "")}${p.demo ? " · Datos de demostración" : ""}</p><div class="bots"><button class="b claro" data-ir="p-${esc(p.id)}-resumen">Abrir expediente</button></div></div><div class="mod">${modulo(x, 1)}</div></section>
      <nav class="acce" aria-label="Accesos rápidos"><button data-ir="proyectos">Mis proyectos</button>${bt.map(([k, t]) => `<button data-ir="p-${esc(p.id)}-${k === "techo" ? "inspeccion" : k}">${t}</button>`).join("")}<button data-ir="reportes">Reportes</button></nav>
      ${sec(
        "Requiere atención",
        al.length
          ? `<ul class="lista">${al
              .slice(0, 12)
              .map(
                ([q, t, ir, r]) =>
                  `<li><button data-ir="${esc(ir)}" class="${r ? "riesgo" : ""}"><b>${esc(t)}</b><span>${esc(q.codigo)} · ${esc(q.cliente)}</span></button></li>`
              )
              .join("")}</ul>${al.length > 12 ? `<p class="nota">Y ${al.length - 12} más en el tablero.</p>` : ""}`
          : vac("Nada pendiente de atención.")
      )}`;
};
