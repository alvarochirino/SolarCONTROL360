/**
 * Gastos · estados, permisos y respaldos.
 */
import { B, O } from "../../enlaces.js";
import { norma } from "@sc360/compartido/gastos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { agregarArchivo } from "../../base/archivos.js";
import { De, G, L, S } from "../../base/estado.js";
import { esc } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { exige } from "../../base/permisos.js";

export const hoy = N.hoy;

export const r2 = N.r2;

export const EST = {
  ORDEN: ["Por entregar", ""],
  ENVIADO: ["Por pagar", "at"],
  OBSERVADO: ["Por corregir", "mal"],
  PAGADO: ["Pagado", "ok"],
  CONFIRMADO: ["Pagado y recibido", "ok"],
  RECLAMO: ["Pago no recibido", "mal"],
  REGISTRADO: ["Registrado", ""],
  ANULADO: ["Anulado", ""],
};

export const TIPO = { COMPRA: "Compra", USO: "Material usado", TRANSPORTE: "Transporte" };

export const PAGABLE = ["ENVIADO", "RECLAMO"];

export const LISTO = ["PAGADO", "CONFIRMADO"];

export const ACEPTA = "image/*,application/pdf";

export const bo = (t, f, a, c = "") => `<button class="b ${c}" data-form="${f}" data-args="${esc(a.join("|"))}">${t}</button>`;

export const ac = (t, f, a, c = "") => `<button class="b ${c}" data-acc="${f}" data-args="${esc(a.join("|"))}">${t}</button>`;

export const pil = e => `<span class="pil ${EST[e][1]}">${EST[e][0]}</span>`;

export const vivos = pid =>
  (pid
    ? De("gastos", pid)
    : L("gastos").filter(g => {
        const p = G("proyectos", g.proyectoId);
        return p && B.veProyecto(p);
      })
  ).filter(g => g.estado !== "ANULADO" && !g.ajeno);

export const orden = (a, b) => b.creadoEn.localeCompare(a.creadoEn);

export const suma = l => r2(l.reduce((a, g) => a + (g.total || 0), 0));

export const yo = () => {
  const f = G("staff", S.uid) || {};
  return f.persona ? O.nomP(f.persona) : S.nombres[S.uid] || "";
};

export { norma };

/* ---------- materiales ---------- */
export const lista = () =>
  O.catalogo()
    .filter(m => m.cat !== "MO")
    .map(m => ({ cod: m.cod, v: `${m.desc} (${m.cod})`, u: m.u, spec: m.spec || "", desc: m.desc }));

export function renglones(its, sinCod) {
  const cat = lista(),
    o = [];
  for (const [k, i] of its.entries()) {
    const n = `Material ${k + 1}: `;
    if (!i.desc) return n + "falta el nombre.";
    if (!(i.cant > 0)) return n + "la cantidad debe ser mayor que cero.";
    if (i.precio !== null && !(i.precio >= 0)) return n + "revise el precio.";
    const m = cat.find(c => c.v === i.desc || norma(c.desc) === norma(i.desc));
    if (!m && sinCod) return `${n}elíjalo de la lista, para descontarlo bien del almacén.`;
    if (!m && !i.u) return n + "falta la unidad.";
    if (!m && !i.spec) return n + "describa la especificación, porque no está en el catálogo.";
    o.push({
      cod: m ? m.cod : "",
      desc: m ? m.desc : i.desc,
      cant: i.cant,
      u: i.u || m.u,
      precio: i.precio,
      spec: i.spec || (m ? m.spec : ""),
    });
  }
  return o;
}

export const valItems = g => (g.items || []).map(i => ({ ...i, desc: i.cod ? `${i.desc} (${i.cod})` : i.desc }));

export const codigo = (pid, id) => `${G("proyectos", pid).codigo}/G${De("gastos", pid).length + 1}-${id.slice(-2)}`;

export async function adjuntar(fs, pid, ref, desc) {
  const r = [];
  for (const f of fs || []) {
    const img = /^image\//.test(f.type);
    r.push({
      c: img ? "fotos" : "documentos",
      id: (
        await agregarArchivo(img ? "fotos" : "documentos", f, {
          proyectoId: pid,
          cat: "RESPALDOS",
          tipo: "Respaldo de gasto",
          desc,
          ref,
        })
      ).id,
    });
  }
  return r;
}

export const abierto = pid => {
  const p = G("proyectos", pid);
  if (p && p.cerrado) {
    aviso("Esta obra ya está cerrada y no admite gastos nuevos.", 1);
    return false;
  }
  return exige("gasto");
};

export const editable = g => !g || ["ORDEN", "ENVIADO", "OBSERVADO", "REGISTRADO"].includes((G("gastos", g.id) || g).estado);

export const hist = (g, t, x) => [...(g.historial || []), { f: new Date().toISOString(), por: S.uid, t, ...(x ? { x } : {}) }];

/* ---------- QR de cobro: foto predeterminada por proyecto ---------- */
export const vigente = q => q && !q.baja && !q.usado && !(q.vence && q.vence < hoy());

/* ---------- oficina: revisar y pagar ---------- */
export const adj = (pid, ref) => [
  ...De("fotos", pid)
    .filter(f => f.ref === ref && !f.anulada)
    .map(f => ({ ...f, c: "fotos" })),
  ...De("documentos", pid)
    .filter(f => f.ref === ref)
    .map(f => ({ ...f, c: "documentos" })),
];

export const veAdj = l =>
  l.length
    ? `<div class="minis">${l
        .map(f => {
          const u = B.url(f, 1);
          return f.c === "fotos"
            ? `<button type="button" data-form="foto" data-args="${esc(f.id)}" aria-label="${esc(f.desc)}"><img ${u ? `src="${esc(u)}"` : `data-local="${esc(f.id)}"`} alt=""></button>`
            : u
              ? `<a class="b chico" href="${esc(u)}" target="_blank" rel="noopener">Ver PDF</a>`
              : `<span>PDF en camino</span>`;
        })
        .join("")}</div>`
    : "";
