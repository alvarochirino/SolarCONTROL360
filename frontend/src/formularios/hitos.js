/**
 * Formularios · hitos.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { agregarArchivo, subirFotos } from "../base/archivos.js";
import { De, G, S } from "../base/estado.js";
import { esc, f10 } from "../base/formato.js";
import { aviso } from "../base/interfaz.js";
import { exige, puede } from "../base/permisos.js";
import { A, F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { quien } from "../base/usuarios.js";
import { ctx, hid } from "../servicios/expediente.js";
import { hoy } from "../servicios/fechas.js";
import { nomGente } from "../servicios/personal.js";

/* ---------- hitos ---------- */
F.hito = (pid, ns) => {
  const n = +ns,
    x = ctx(pid),
    h = T.HITOS[n - 1],
    d = x.hitos.get(n) || {};
  if (d.estado === "VALIDADO") return F.hitover(pid, ns);
  const bi = N.bloqueosInicio(n, x),
    ini = !d.estado || d.estado === "PENDIENTE";
  return {
    titulo: `Hito ${n} · ${h.nombre}`,
    intro: ini && bi.length ? `<b>No se puede iniciar todavía:</b><ul>${bi.map(b => `<li>${esc(b)}</li>`).join("")}</ul>` : "",
    valores: { inicio: hoy(), pct: 0, responsable: x.p.supervisor, ...d, fotos: null },
    campos: [
      {
        k: "estado",
        l: "Estado",
        t: "sel",
        req: 1,
        op: [
          ["PENDIENTE", "Pendiente"],
          ["INICIADO", "Iniciado"],
          ["CONCLUIDO", "Concluido"],
        ],
        def: d.estado || "PENDIENTE",
      },
      { k: "pct", l: "Avance", u: "%", t: "num" },
      { k: "prog", l: "Fecha programada", t: "date" },
      { k: "inicio", l: "Fecha de inicio", t: "date" },
      { k: "fin", l: "Fecha de finalización", t: "date" },
      { k: "responsable", l: "Responsable", lista: nomGente() },
      { k: "obs", l: "Observaciones", t: "area" },
      ...(h.fotos.length ? h.fotos : ["INMUEBLE"]).map(c => ({
        k: "ft_" + c,
        l: "Fotos: " + T.FOTOS.find(f => f[0] === c)[1] + (h.fotos.length ? " (obligatorias para cerrar)" : ""),
        t: "fotos",
      })),
      { k: "docs", l: "Documentos", t: "archivo", acepta: "application/pdf,image/*", varios: 1 },
    ],
    async guardar(v) {
      if (v.estado !== "PENDIENTE" && ini && bi.length) return "No se puede iniciar: " + bi[0];
      if (v.pct < 0 || v.pct > 100) return "El avance va de 0 a 100.";
      if (v.fin && v.inicio && v.fin < v.inicio) return "La finalización no puede ser anterior al inicio.";
      if (v.estado === "CONCLUIDO") {
        v.pct = 100;
        v.fin = v.fin || hoy();
      }
      if (v.estado === "PENDIENTE") {
        v.pct = 0;
        v.inicio = d.inicio || "";
      }
      for (const k in v)
        if (k.startsWith("ft_")) {
          await subirFotos(v[k], { proyectoId: pid, cat: k.slice(3), ref: hid(pid, n), etapa: n, desc: h.nombre });
          delete v[k];
        }
      for (const f of v.docs)
        await agregarArchivo("documentos", f, { proyectoId: pid, tipo: "Otro", desc: h.nombre, ref: hid(pid, n) });
      delete v.docs;
      await guardar("hitos", { ...d, ...v, id: hid(pid, n), proyectoId: pid, n });
    },
  };
};

F.hitover = (pid, ns) => {
  const d = G("hitos", hid(pid, ns)),
    h = T.HITOS[ns - 1];
  return {
    titulo: `Hito ${ns} · ${h.nombre}`,
    intro: `<p>Validado por ${esc(quien(d.validado.por))} el ${f10(d.validado.fecha)}.</p><p>${esc(d.obs || "")}</p>`,
    boton: "Reabrir hito",
    campos: puede("hito_validar") ? [{ k: "motivo", l: "Motivo para reabrir", t: "area", req: 1 }] : [],
    async guardar(v) {
      if (!exige("hito_validar")) return "Sin permiso";
      const post = De("hitos", pid).filter(o => o.estado === "VALIDADO" && T.HITOS[o.n - 1].dep.includes(+ns));
      if (post.length) return "Primero reabrir los hitos que dependen de éste: " + post.map(o => o.n).join(", ");
      await guardar(
        "hitos",
        {
          ...d,
          estado: "INICIADO",
          pct: 90,
          validado: null,
          reaperturas: [...(d.reaperturas || []), { por: S.uid, fecha: hoy(), motivo: v.motivo }],
        },
        v.motivo
      );
    },
  };
};

A.validarhito = async (pid, ns) => {
  const n = +ns,
    x = ctx(pid),
    d = x.hitos.get(n) || {};
  if (d.estado !== "CONCLUIDO") return aviso("El hito debe estar concluido.", 1);
  const b = N.bloqueosCierre(n, x);
  if (b.length) return aviso("No se puede validar: " + b.join("; "), 1);
  await guardar("hitos", { ...d, estado: "VALIDADO", pct: 100, validado: { por: S.uid, fecha: hoy() } }, "Validación");
  const eq = { 10: "Panel solar", 13: "Inversor", 14: "Batería" }[n];
  if (eq)
    for (const e of De("equipos", pid).filter(e => e.tipo === eq && e.estado === "Recibido"))
      await guardar("equipos", {
        ...e,
        estado: "Instalado",
        historial: [...(e.historial || []), { f: hoy(), t: `Instalado, hito ${n}`, por: S.uid }],
      });
  aviso(`Hito ${n} validado`);
};
