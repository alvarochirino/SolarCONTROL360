/**
 * Gastos · pantallas en la app de campo.
 */
import { B, COT } from "../../enlaces.js";
import { G, S } from "../../base/estado.js";
import { bs, esc, f10 } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { puede } from "../../base/permisos.js";
import { LISTO, PAGABLE, TIPO, adj, orden, pil, suma, veAdj, vivos } from "./comun.js";
import { botonesPropios, datosT, detalle } from "./ficha.js";
import { imgQR, miQR } from "./qr.js";

/* ---------- app de campo ---------- */
const cb = (t, f, a, c = "") => `<button class="cb ${c}" data-form="${f}" data-args="${esc(a.join("|"))}">${t}</button>`;

const avisosPago = () => vivos().filter(g => g.creadoPor === S.uid && ["PAGADO", "OBSERVADO"].includes(g.estado));

const tarjeta = g =>
  `<section class="cs ${g.estado === "PAGADO" ? "ok" : "falta"}">${g.estado === "PAGADO" ? `<b>Pago efectuado: ${bs(g.total)}</b><p>${esc(g.codigo)} · ${f10(g.pago.fecha)} · comprobante ${esc(g.pago.trans)}${g.pago.n > 1 ? `. Llegó junto con otros, por ${bs(g.pago.lote)}` : ""}</p>${g.pago.nota ? `<p>${esc(g.pago.nota)}</p>` : ""}${veAdj(adj(g.proyectoId, g.pago.id))}<button class="cb pri" data-acc="confirmarpago" data-args="${esc(g.id)}">Sí, lo recibí</button>${cb("No veo el pago", "reclamo", [g.id])}` : `<b>Falta corregir ${esc(g.codigo)}</b><p>${esc(g.observado.motivo)}</p>${botonesPropios(g, cb)}`}</section>`;

export const inicio = () => {
  if (!puede("gasto")) return "";
  const a = avisosPago();
  return (
    a.slice(0, 2).map(tarjeta).join("") +
    (a.length > 2
      ? `<button class="cb" data-ir="campo-gastos">Ver ${a.length - 2} aviso${a.length > 3 ? "s" : ""} más de pago</button>`
      : "")
  );
};

export function campo(x) {
  const pid = x.p.id,
    l = vivos(pid)
      .filter(g => g.creadoPor === S.uid || S.rol !== "TECNICO")
      .sort(orden),
    a = avisosPago(),
    otros = l.filter(g => !a.includes(g)),
    pen = l.filter(g => PAGABLE.includes(g.estado)),
    pag = l.filter(g => LISTO.includes(g.estado)),
    q = miQR(pid),
    pu = puede("gasto") && !x.p.cerrado;
  return `<h1>Gastos y pagos</h1><p>Registre lo que compró, usó o transportó. La oficina lo recibe con su respaldo y le paga por QR.</p><ul class="est3 dos2"><li>Por cobrar<b>${bs(suma(pen))}</b></li><li class="si">Pagado<b>${bs(suma(pag))}</b></li></ul>${a.map(tarjeta).join("")}${pu ? `${cb("Registrar una compra", "gasto", [pid], "pri")}${cb("Pedir un transporte", "transporte", [pid])}${cb("Registrar material usado", "uso", [pid])}` : `<p class="okc">${x.p.cerrado ? "Esta obra ya está cerrada." : "Este perfil no registra gastos."}</p>`}
      <section class="cs ${q ? "ok" : "falta"}"><b>QR de cobro de esta obra</b>${q ? `<div class="miqr"><button data-form="verqr" data-args="${esc(q.id)}" aria-label="Ver QR">${imgQR(q, "qrm")}</button><p>${esc(q.titular)}<br><small>${esc(q.banco || "")}${q.vence ? " · vence " + f10(q.vence) : ""}</small></p></div>` : "<p>Cárguelo una sola vez y servirá para todas las reposiciones de la obra.</p>"}${pu ? cb(q ? "Cambiar QR" : "Cargar mi QR", "qr", [pid], q ? "" : "pri") : ""}</section>
      ${otros.length ? `<h2>Mis registros</h2>` : ""}${otros
        .map(
          g =>
            `<section class="cs"><b>${TIPO[g.tipo]}${g.total ? " · " + bs(g.total) : ""}</b> ${pil(g.estado)}<p>${esc(
              g.proveedor ||
                g.items
                  .map(i => i.desc)
                  .join(", ")
                  .slice(0, 70)
            )} · ${f10(g.fecha)}<br><small>${esc(g.codigo)}</small></p><details><summary>Ver detalle de ${esc(g.codigo)}</summary>${detalle(g)}${g.tipo === "TRANSPORTE" ? datosT(g) : ""}${veAdj(adj(pid, g.id))}${g.pago ? `<p>Pagado el ${f10(g.pago.fecha)}, comprobante ${esc(g.pago.trans)}</p>${veAdj(adj(pid, g.pago.id))}` : ""}</details>${g.estado === "ENVIADO" ? `<a class="cb enl" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`Buenas. Registré ${g.codigo} por ${bs(g.total)} (${g.proveedor}). El respaldo y el QR están en SOLARCONTROL 360, sección Pagos. Muchas gracias.`)}">Avisar por WhatsApp</a>` : ""}${pu ? botonesPropios(g, cb) : ""}</section>`
        )
        .join("")}`;
}

/* ---------- avisos dentro de la aplicación ---------- */
let visto = null;

export function marca() {
  const l = S.D.gastos,
    a = document.querySelector('#nav a[href="#pagos"]'),
    n = puede("pagar") ? [...l.values()].filter(g => PAGABLE.includes(g.estado)).length : 0,
    m = puede("gasto") ? avisosPago().length : 0;
  if (a) n ? (a.dataset.n = n) : delete a.dataset.n;
  const ct = document.querySelector('#nav a[href="#cotizador"]'),
    cn = COT.nuevos();
  if (ct) cn ? (ct.dataset.n = cn) : delete ct.dataset.n;
  const c = document.querySelector('.ctab a[href="#campo-gastos"]');
  if (c && m) c.dataset.n = m;
  if (!S.listo) return;
  const e = new Map([...l].map(([k, g]) => [k, g.estado]));
  if (visto)
    for (const [k, s] of e) {
      const v = visto.get(k);
      if (v === s) continue;
      const g = l.get(k),
        p = G("proyectos", g.proyectoId);
      if (!p || !B.veProyecto(p) || g.actualizadoPor === S.uid) continue;
      if (puede("pagar") && PAGABLE.includes(s))
        aviso(
          s === "RECLAMO" ? `${g.codigo}: el instalador no ve el pago` : `Nuevo pago por realizar: ${bs(g.total)}, ${p.cliente}`
        );
      else if (g.creadoPor === S.uid && s === "PAGADO")
        aviso(`Le pagaron ${bs(g.total)} de ${g.codigo}. Muchas gracias por su trabajo.`);
      else if (g.creadoPor === S.uid && s === "OBSERVADO") aviso(`La oficina pidió corregir ${g.codigo}, por favor.`);
      else continue;
      try {
        navigator.vibrate && navigator.vibrate(120);
      } catch {}
    }
  visto = e;
}
