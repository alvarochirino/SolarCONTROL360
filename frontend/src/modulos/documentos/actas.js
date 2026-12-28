/**
 * Emisión, firma y anulación de actas.
 */
import { B, O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De, G, S } from "../../base/estado.js";
import { f10, nid } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { A, F } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";
import { bajar } from "./librerias.js";
import { docPdf, secciones } from "./pdf.js";

const plano = s =>
  JSON.parse(JSON.stringify(s, (k, v) => (v === undefined ? "" : v))).map(q => ({
    ...q,
    ...(q.body ? { body: q.body.map(r => ({ r })) } : {}),
    ...(q.kv ? { kv: q.kv.map(r => ({ r })) } : {}),
  }));

const hondo = s =>
  s.map(q => ({
    ...q,
    ...(q.body ? { body: q.body.map(o => o.r) } : {}),
    ...(q.kv ? { kv: q.kv.map(o => o.r) } : {}),
    ...(q.fotosId ? { fotos: q.fotosId.map(i => G("fotos", i)).filter(Boolean) } : {}),
  }));

const previa = (tipo, x) => {
  const b = [],
    v = n => (x.hitos.get(n) || {}).estado === "VALIDADO",
    pp = N.pruebasPendientes(x.pruebas, +x.p.bateria_kwh > 0);
  if (tipo === "INICIO") {
    if (!(x.comp || {}).diseno) b.push("el diseño definitivo no está aprobado");
    if (!N.techoHabilita((x.insp || {}).techo)) b.push("el techo no está habilitado");
  }
  if (["PROV", "MARCHA"].includes(tipo) && pp.length) b.push("faltan pruebas conformes: " + pp.join(", "));
  if (tipo === "PROV" && !v(21)) b.push("la puesta en marcha no está validada");
  if (tipo === "DEF") {
    if (!v(23)) b.push("la entrega provisional no está validada");
    if (x.obs.some(o => o.estado !== "Resuelta")) b.push("hay observaciones sin resolver");
  }
  if (tipo === "INSP" && !(x.insp || {}).general) b.push("no hay inspección registrada");
  if (tipo === "TECHO" && !((x.insp || {}).techo || {}).dictamen) b.push("el techo no tiene clasificación");
  if (tipo === "CIERRE" && !v(25)) b.push("la entrega definitiva no está validada");
  return b;
};

F.acta = (pid, tipo) => {
  const x = O.ctx(pid),
    n = T.ACTAS.find(a => a[0] === tipo)[1],
    b = previa(tipo, x);
  if (b.length) {
    aviso("No se puede emitir: " + b.join("; "), 1);
    return;
  }
  return {
    titulo: n,
    boton: "Emitir documento",
    intro: "El contenido se toma de los registros y queda fijo al emitir. Se puede firmar ahora o después.",
    valores: {
      fecha: N.hoy(),
      hora: new Date().toTimeString().slice(0, 5),
      nc: x.p.cliente,
      ns: x.p.supervisor,
      nt: x.p.responsable,
    },
    campos: [
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "hora", l: "Hora", t: "time", req: 1 },
      { k: "participantes", l: "Otros participantes", ancho: 1 },
      { k: "obs", l: "Observaciones", t: "area" },
      ...FIR,
    ],
    async guardar(v) {
      const sec = plano(secciones(tipo, x)),
        num2 = De("actas", pid).filter(a => a.tipo === tipo).length + 1,
        cont = JSON.stringify([tipo, v.fecha, v.hora, v.participantes, v.obs, sec]);
      await guardar("actas", {
        id: nid("ACT"),
        proyectoId: pid,
        tipo,
        titulo: n,
        numero: `${x.p.codigo}-${tipo}-${num2}`,
        fecha: v.fecha,
        hora: v.hora,
        participantes: v.participantes,
        obs: v.obs,
        sec,
        sha256: await B.sha(new Blob([cont])),
        firmas: firmas(v, {}),
        nombres: { cliente: v.nc, supervisor: v.ns, tecnico: v.nt },
      });
    },
  };
};

const FIR = [
  { t: "titulo", l: "Firmas" },
  { k: "nc", l: "Nombre del cliente o representante" },
  { k: "fc", l: "Firma del cliente", t: "firma" },
  { k: "ns", l: "Nombre del supervisor" },
  { k: "fs", l: "Firma del supervisor", t: "firma" },
  { k: "nt", l: "Nombre del responsable técnico" },
  { k: "ft", l: "Firma del responsable técnico", t: "firma" },
];

const firmas = (v, a) => ({
  cliente: v.fc || a.cliente || "",
  supervisor: v.fs || a.supervisor || "",
  tecnico: v.ft || a.tecnico || "",
});

F.firmar = id => {
  const a = G("actas", id),
    f = a.firmas || {},
    map = { fc: "cliente", nc: "cliente", fs: "supervisor", ns: "supervisor", ft: "tecnico", nt: "tecnico" };
  return {
    titulo: "Firmar " + a.titulo,
    valores: { nc: a.nombres.cliente, ns: a.nombres.supervisor, nt: a.nombres.tecnico },
    campos: FIR.filter(c => !c.k || !f[map[c.k]]),
    async guardar(v) {
      await guardar("actas", {
        ...a,
        firmas: firmas(v, f),
        nombres: {
          cliente: v.nc || a.nombres.cliente,
          supervisor: v.ns || a.nombres.supervisor,
          tecnico: v.nt || a.nombres.tecnico,
        },
      });
    },
  };
};

F.anularacta = id => ({
  titulo: "Anular documento",
  campos: [{ k: "motivo", l: "Motivo", t: "area", req: 1 }],
  async guardar(v) {
    await guardar("actas", { ...G("actas", id), anulada: { por: S.uid, fecha: N.hoy(), motivo: v.motivo } });
  },
});

A.pdfacta = async id => {
  const a = G("actas", id),
    p = G("proyectos", a.proyectoId);
  aviso("Generando PDF…");
  const sec = [
    {
      kv: [
        ["Documento", a.numero],
        ["Fecha y hora", `${f10(a.fecha)} ${a.hora}`],
        ["Otros participantes", a.participantes || "-"],
        ...(a.anulada ? [["ANULADO", a.anulada.motivo]] : []),
      ],
    },
    ...hondo(a.sec),
    { t: "Observaciones", txt: a.obs || "Sin observaciones." },
  ];
  await bajar(
    `${a.numero} ${a.titulo}.pdf`,
    await docPdf(a.titulo, p, sec, {
      num: a.numero,
      pie: `Huella SHA-256 ${a.sha256.slice(0, 32)}`,
      firmas: [
        ["cliente", "Cliente"],
        ["supervisor", "Supervisor de obra"],
        ["tecnico", "Responsable técnico"],
      ].map(([k, rol]) => ({ rol, nombre: a.firmas[k] ? a.nombres[k] : "", img: a.firmas[k] })),
    })
  );
};
