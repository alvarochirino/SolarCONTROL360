/**
 * Gastos · QR de cobro.
 */
import { B, DOCS } from "../../enlaces.js";
import { agregarArchivo } from "../../base/archivos.js";
import { De, G, L, S } from "../../base/estado.js";
import { esc, f10, nid } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { exige } from "../../base/permisos.js";
import { A, F } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";
import { LISTO, abierto, hoy, norma, orden, vigente, vivos, yo } from "./comun.js";

export const qrs = pid =>
  De("qrs", pid)
    .filter(vigente)
    .sort((a, b) => (b.pred ? 1 : 0) - (a.pred ? 1 : 0) || orden(a, b));

export const miQR = pid => {
  const l = qrs(pid),
    m = l.filter(q => q.creadoPor === S.uid && q.rol === "Instalador");
  return m.find(q => q.pred) || m[0] || l.find(q => q.pred) || null;
};

const fotoQR = q => q && G("fotos", q.fotoId);

export const imgQR = (q, c = "qr") => {
  const f = fotoQR(q);
  if (!f) return `<div class="${c}"><p>El QR todavía no llegó desde el otro teléfono.</p></div>`;
  const u = B.url(f, 0);
  return `<img class="${c}" ${u ? `src="${esc(u)}"` : `data-local="${esc(f.id)}"`} alt="Código QR de cobro de ${esc(q.titular)}">`;
};

export async function registrarQR(pid, v, extra = {}) {
  const a = (v.qrf || [])[0];
  if (!a) throw new Error("Falta la foto del QR.");
  if (!/^image\//.test(a.type)) throw new Error("El QR debe ser una imagen.");
  if (!v.qrt) throw new Error("Falta el nombre del titular de la cuenta.");
  if (v.qrv && v.qrv < hoy()) throw new Error("Ese QR ya venció. Genere uno nuevo en su banco.");
  const t = await B.limite(DOCS.codigo(a), 9000).catch(() => null),
    hu = t ? await B.sha(new Blob([t])) : "";
  if (hu) {
    const o = L("qrs").find(q => q.huella === hu && norma(q.titular) !== norma(v.qrt));
    if (o) throw new Error(`Este mismo QR ya está registrado a nombre de ${o.titular}. Revise el titular.`);
    const y = qrs(pid).find(q => q.huella === hu);
    if (y) return y;
  }
  const id = nid("QR"),
    f = await agregarArchivo("fotos", a, {
      proyectoId: pid,
      cat: "RESPALDOS",
      tipo: "Identificación",
      desc: "QR de cobro de " + v.qrt,
      ref: id,
    }),
    pred = !!extra.pred || (!qrs(pid).some(q => q.pred) && extra.rol === "Instalador");
  if (pred) for (const q of De("qrs", pid)) if (q.pred) await guardar("qrs", { ...q, pred: false });
  return guardar("qrs", {
    id,
    proyectoId: pid,
    titular: v.qrt,
    banco: v.qrb || "",
    uso: v.qru || "VARIOS",
    vence: v.qrv || "",
    rol: extra.rol || "Instalador",
    pred,
    fotoId: f.id,
    huella: hu,
    legible: !!t,
    ...(extra.demo ? { demo: true } : {}),
  });
}

export const camposQR = (pid, g) => {
  const l = qrs(pid),
    a = g && qrs(pid).find(q => q.id === g.qrId),
    d = a || miQR(pid);
  return [
    { t: "titulo", l: "¿A qué QR le pagamos?" },
    {
      k: "qr",
      l: "QR de cobro",
      t: "sel",
      req: 1,
      ancho: 1,
      op: [
        ...l.map(q => [q.id, `${q.titular}${q.banco ? " · " + q.banco : ""} · ${q.rol}${q.pred ? " (predeterminado)" : ""}`]),
        ["NUEVO", "Cargar otro QR"],
      ],
      def: d ? d.id : "NUEVO",
      ayuda: "Confirme que el titular es quien debe cobrar",
    },
    { k: "qrf", l: "Foto o captura del QR", t: "archivo", acepta: "image/*", req: 1, si: ["qr", "NUEVO"] },
    { k: "qrt", l: "Titular de la cuenta", req: 1, si: ["qr", "NUEVO"], ayuda: "Tal como figura en el banco" },
    { k: "qrb", l: "Banco o billetera", si: ["qr", "NUEVO"] },
    { k: "qru", l: "¿Cuántas veces sirve?", t: "sel", op: USOS, def: "VARIOS", req: 1, si: ["qr", "NUEVO"] },
    { k: "qrv", l: "Fecha de vencimiento", t: "date", si: ["qr", "NUEVO"], ayuda: "Si su banco la indica" },
  ];
};

const USOS = [
  ["VARIOS", "Varias veces, con monto libre"],
  ["UNICO", "Un solo pago"],
];

export const elegirQR = async (pid, v) =>
  v.qr === "NUEVO" ? (await registrarQR(pid, v, { rol: v.quien === "DIRECTO" ? "Proveedor" : "Instalador" })).id : v.qr;

export const QUIEN = [
  ["REPOSICION", "Ya pagué yo: solicito la reposición"],
  ["DIRECTO", "Falta pagar: páguenle al proveedor"],
];

F.qr = pid => {
  if (!abierto(pid)) return;
  return {
    titulo: "QR de cobro del proyecto",
    boton: "Guardar QR",
    valores: { qrt: yo(), pred: true, qru: "VARIOS" },
    intro:
      "<p>Suba una sola vez la imagen que genera su banco. Quedará como predeterminada para las reposiciones de esta obra.</p>",
    campos: [
      {
        k: "qrf",
        l: "Foto o captura del QR",
        t: "archivo",
        acepta: "image/*",
        req: 1,
        ayuda: "Mejor la captura original que una foto de la pantalla",
      },
      { k: "qrt", l: "Titular de la cuenta", req: 1, ayuda: "Tal como figura en el banco" },
      { k: "qrb", l: "Banco o billetera" },
      { k: "rol", l: "¿De quién es?", t: "sel", op: ["Instalador", "Proveedor", "Transportista"], def: "Instalador", req: 1 },
      { k: "qru", l: "¿Cuántas veces sirve?", t: "sel", op: USOS, req: 1 },
      { k: "qrv", l: "Fecha de vencimiento", t: "date", ayuda: "Si su banco la indica" },
      { k: "pred", l: "Usar como predeterminado de esta obra", t: "chk" },
    ],
    async guardar(v) {
      const q = await registrarQR(pid, v, { rol: v.rol, pred: v.pred });
      if (!q.legible) {
        setTimeout(
          () => aviso("QR guardado, pero no pudimos leer el código. Revise que se vea completo y nítido, por favor.", 1),
          200
        );
        return false;
      }
    },
  };
};

A.qrpred = async id => {
  const q = G("qrs", id);
  if (!exige("gasto")) return;
  for (const o of De("qrs", q.proyectoId)) if (o.pred && o.id !== id) await guardar("qrs", { ...o, pred: false });
  await guardar("qrs", { ...q, pred: true });
  aviso("QR predeterminado actualizado");
};

A.qrbaja = async id => {
  const q = G("qrs", id);
  if (!exige("gasto")) return;
  const u = vivos(q.proyectoId).filter(g => g.qrId === id && !LISTO.includes(g.estado));
  if (u.length) return aviso(`Hay ${u.length} gasto(s) sin pagar con este QR. Primero cámbielo en ellos.`, 1);
  await guardar("qrs", { ...q, baja: { por: S.uid, fecha: hoy() }, pred: false });
  aviso("QR retirado");
};

A.bajarqr = async id => {
  const q = G("qrs", id),
    f = fotoQR(q);
  await DOCS.bajar(`QR ${q.titular}.${/png/.test(f.mime) ? "png" : "jpg"}`, await B.blobDe(f));
};

F.verqr = id => {
  const q = G("qrs", id);
  setTimeout(B.pintar, 30);
  return {
    titulo: "QR de cobro",
    intro: `${imgQR(q)}<p class="cen"><b>${esc(q.titular)}</b><br>${esc([q.banco, q.rol, q.uso === "UNICO" ? "un solo pago" : "", q.vence ? "vence " + f10(q.vence) : ""].filter(Boolean).join(" · "))}</p>${q.legible ? "" : `<p class="alerta">El código no se pudo leer automáticamente. Revise que esté completo.</p>`}`,
    campos: [],
  };
};
