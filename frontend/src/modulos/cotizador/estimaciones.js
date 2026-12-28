/**
 * Cotizador · cálculos guardados.
 */
import { B, O } from "../../enlaces.js";
import { G, S } from "../../base/estado.js";
import { nid } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { exige, puede } from "../../base/permisos.js";
import { A, F } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";
import { VACIO, bs0, calc, entrada, fijarMas, fijarSt, guardaLocal, hoy, n0, r2, st } from "./estado.js";

const EST = {
  CAMPO: ["Nuevo de campo", "at"],
  BORRADOR: ["Borrador", ""],
  COTIZADA: ["Cotizada", "ok"],
  PROYECTO: ["Convertida en obra", "ok"],
};

export const pilE = x => `<span class="pil ${EST[x.estado][1]}">${EST[x.estado][0]}</span>`;

export const resumen = r => ({
  n: r.d.n,
  kwp: r.d.kwp,
  kw: r.d.kw,
  inv: r.d.inv.m,
  fases: r.d.fases,
  gen: Math.round(r.g.anual),
  cob: r.g.cob ? r2(r.g.cob) : null,
  ahorro: r.g.ahorro ? Math.round(r.g.ahorro) : null,
  sf: r.p ? r.p.sf_bs : null,
  cf: r.p ? r.p.cf_bs : null,
  band: r.p ? r.p.band : null,
  ret: r.ret ? r2(r.ret) : null,
  nivel: r.nivel,
});

export const congelar = r => {
  const p = r.K,
    q = r.p ? { sf_bs: r.p.sf_bs, cf_bs: r.p.cf_bs, band: r.p.band } : null;
  return JSON.parse(
    JSON.stringify({
      d: { ...r.d },
      c: r.c,
      g: r.g,
      T: r.T,
      ls: r.ls.map(l => ({ cod: l.cod, cat: l.cat, desc: l.desc, u: l.u, req: l.req, spec: l.spec })),
      p: q,
      av: r.av,
      mej: r.mej,
      bg: r.bg,
      nivel: r.nivel,
      ret: r.ret,
      ret_cf: r.ret_cf,
      acum: r.acum,
      categoria: r.categoria,
      K: {
        alza: p.alza,
        deg: p.deg,
        vida: p.vida,
        pr: p.pr,
        tax: p.tax,
        firma: p.firma,
        cuotas: p.cuotas,
        validez: p.validez,
        panel: p.panel,
      },
    })
  );
};

export let ultimo = null;

// id de la estimación abierta
F.estguardar = () => {
  const r = calc();
  if (r.falta) {
    aviso(r.falta, 1);
    return;
  }
  if (!exige("estimar")) return;
  const x = ultimo && G("estimaciones", ultimo),
    // Una cotización ya emitida sólo la cambia la oficina: para los demás es un cálculo nuevo.
    mio = x && x.estado !== "PROYECTO" && (!x.numero || puede("cotizar")) ? x : null,
    cp = document.body.classList.contains("encampo");
  return {
    titulo: cp ? "Enviar a la oficina" : "Guardar cálculo",
    boton: cp ? "Enviar" : "Guardar",
    hecho: cp ? "Enviado. La oficina prepara la cotización. Muchas gracias." : "Cálculo guardado",
    valores: mio || {},
    intro: `<p>${r.d.n} paneles, ${n0(r.d.kwp, 2)} kWp${r.p ? `, ${bs0(r.p.sf_bs)}` : ""}.</p>`,
    campos: [
      { k: "cliente", l: "Nombre del cliente", req: 1 },
      { k: "telefono", l: "Teléfono", t: "tel" },
      { k: "direccion", l: "Dirección", ancho: 1 },
      { k: "municipio", l: "Municipio", def: "Santa Cruz de la Sierra" },
      { k: "gps", l: "Ubicación GPS", ayuda: "Pegue el enlace de Google Maps o latitud, longitud" },
      { k: "obs", l: "Lo que observó", t: "area" },
    ],
    async guardar(v) {
      if (v.gps && !O.coord(v.gps)) return "No se reconoce la ubicación. Use el formato -17.7833, -63.1821.";
      const id = mio ? mio.id : nid("EST");
      await guardar("estimaciones", {
        ...(mio || {}),
        ...v,
        id,
        fecha: mio ? mio.fecha : hoy(),
        entrada: entrada(),
        r: resumen(r),
        estado: mio ? (mio.estado === "COTIZADA" ? "BORRADOR" : mio.estado) : cp ? "CAMPO" : "BORRADOR",
      });
      ultimo = id;
    },
  };
};

A.estabrir = id => {
  const x = G("estimaciones", id);
  fijarSt({ ...VACIO });
  for (const k in x.entrada)
    st[k] =
      typeof x.entrada[k] === "number"
        ? String(x.entrada[k]).replace(".", ["inv_kw", "mes", "fases"].includes(k) ? "." : ",")
        : x.entrada[k];
  ultimo = id;
  fijarMas(true);
  guardaLocal();
  location.hash = document.body.classList.contains("encampo") ? "campo-estimar" : "cotizador";
  B.pintar();
  scrollTo(0, 0);
};

A.estsoltar = () => {
  ultimo = null;
  A.estnuevo();
};

F.estanular = id => ({
  titulo: "Descartar cálculo",
  boton: "Descartar",
  campos: [{ k: "motivo", l: "Motivo", req: 1, ancho: 1 }],
  async guardar(v) {
    await guardar(
      "estimaciones",
      { ...G("estimaciones", id), anulada: { por: S.uid, fecha: hoy(), motivo: v.motivo } },
      v.motivo
    );
    if (ultimo === id) ultimo = null;
  },
});

/** Cambia «ultimo» desde otros módulos (una importación es de sólo lectura). */
export const fijarUltimo = v => (ultimo = v);
