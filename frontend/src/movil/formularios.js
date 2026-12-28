/**
 * App de campo · formularios breves y cámara.
 */
import { B, O } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, L, S } from "../base/estado.js";
import { esc, nid } from "../base/formato.js";
import { A, F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { ANTES, SEG } from "./mensajes.js";
import { hoy, persona } from "./persona.js";

/* ---------- formularios propios, con preguntas cortas ---------- */
F.empezar = (pid, ns) => {
  const n = +ns,
    h = T.HITOS[n - 1],
    l = SEG.filter(s => h.riesgo.includes(s[0]))
      .slice(0, 3)
      .map(s => s[1]);
  return {
    titulo: "Antes de empezar",
    boton: "Entendido, empiezo con cuidado",
    intro: `<div class="guia"><img src="/img/guia.jpg" alt=""><div><b>${esc(h.nombre)}</b><p>Un minuto para repasar esto con su equipo, por favor.</p></div></div><ul class="antes">${[...(ANTES[n] || []), ...l].map(t => `<li>${esc(t)}</li>`).join("")}</ul>`,
    campos: [{ k: "ok", l: "Lo repasé con mi equipo y tenemos el equipo de protección puesto", t: "chk" }],
    async guardar(v) {
      if (!v.ok) return "confirme el repaso de seguridad antes de empezar.";
      const x = O.ctx(pid),
        b = N.bloqueosInicio(n, x);
      if (b.length) return b[0];
      const d = x.hitos.get(n) || {},
        p = persona();
      await guardar("hitos", {
        ...d,
        id: O.hid(pid, n),
        proyectoId: pid,
        n,
        estado: "INICIADO",
        pct: 10,
        inicio: hoy(),
        responsable: d.responsable || (p ? p.nombre : ""),
        repaso: { por: S.uid, en: new Date().toISOString() },
      });
    },
  };
};

F.terminar = (pid, ns) => ({
  titulo: "Terminar etapa",
  boton: "Terminé la etapa",
  campos: [
    { k: "limpio", l: "El área quedó limpia y segura", t: "chk" },
    { k: "obs", l: "¿Algo que deba saber su supervisor?", t: "area" },
  ],
  async guardar(v) {
    if (!v.limpio) return "confirme que el área quedó limpia y segura.";
    const d = G("hitos", O.hid(pid, ns));
    await guardar("hitos", { ...d, estado: "CONCLUIDO", pct: 100, fin: hoy(), obs: [d.obs, v.obs].filter(Boolean).join(". ") });
  },
});

F.obscampo = (pid, t) => ({
  titulo: "Hacer una observación",
  valores: { tipo: t || "Instalación" },
  intro: "<p>Cuéntenos con confianza lo que vio. Su observación ayuda a entregar una mejor obra.</p>",
  boton: "Enviar observación",
  campos: [
    {
      k: "tipo",
      l: "Se trata de",
      t: "sel",
      op: ["Instalación", "Material o equipo", "Techo o inmueble", "Seguridad", "Cliente o vecinos"],
      req: 1,
    },
    { k: "texto", l: "¿Qué observó?", t: "area", req: 1 },
    { k: "fotos", l: "Fotografía", t: "fotos" },
  ],
  async guardar(v) {
    const k = nid("OBS"),
      pe = persona();
    await B.subirFotos(v.fotos, { proyectoId: pid, cat: "INCIDENTES", ref: k, desc: v.texto.slice(0, 80) });
    await guardar("observaciones", {
      id: k,
      proyectoId: pid,
      texto: `${v.tipo}: ${v.texto}`,
      origen: "Instalador",
      informo: pe ? pe.nombre : "",
      responsable: G("proyectos", pid).supervisor || "",
      limite: "",
      estado: "Abierta",
      fecha: hoy(),
    });
  },
});

F.beneficios = () => {
  const b = O.cfg().beneficios || {};
  return {
    titulo: "Beneficios por perfil",
    intro: "Uno por línea. Cada persona los ve en Mi perfil, en la app de campo.",
    valores: Object.fromEntries(Object.keys(T.ROLES).map(k => [k, (b[k] || []).join("\n")])),
    campos: Object.entries(T.ROLES)
      .filter(([k]) => k !== "CONSULTA")
      .map(([k, r]) => ({ k, l: r[0], t: "area" })),
    async guardar(v) {
      const o = {};
      for (const k in v) {
        const l = v[k]
          .split("\n")
          .map(s => s.trim())
          .filter(Boolean);
        if (l.length) o[k] = l;
      }
      await guardar("config", { ...O.cfg(), id: "general", beneficios: o });
    },
  };
};

A.fotocampo = (pid, cat, n) => {
  if (!B.exige("fotos")) return;
  const i = document.createElement("input");
  i.type = "file";
  i.accept = "image/*";
  i.multiple = true;
  i.onchange = async () => {
    const fs = [...i.files];
    if (!fs.length) return;
    const nm = T.FOTOS.find(t => t[0] === cat)[1];
    await B.subirFotos(fs, { proyectoId: pid, cat, tipo: "Avance", desc: nm, ref: n ? O.hid(pid, n) : "", etapa: n ? +n : null });
    const p = G("proyectos", pid),
      g = L("fotos").find(f => f.proyectoId === pid && f.lat);
    if (g && p && !p.lat && !p.cerrado) await guardar("proyectos", { ...p, lat: g.lat, lon: g.lon });
    B.aviso(fs.length > 1 ? `${fs.length} fotografías guardadas. Muchas gracias.` : "Fotografía guardada. Muchas gracias.");
  };
  i.click();
};
