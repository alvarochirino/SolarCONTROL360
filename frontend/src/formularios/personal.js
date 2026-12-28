/**
 * Formularios · personal y jornadas.
 */
import { B } from "../enlaces.js";
import { subirFotos } from "../base/archivos.js";
import { G, S } from "../base/estado.js";
import { f10, nid } from "../base/formato.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { cfg } from "../servicios/configuracion.js";
import { SN, hora, hoy } from "../servicios/fechas.js";
import { nomGente, opGente } from "../servicios/personal.js";

/* ---------- personal, jornadas, herramientas ---------- */
F.persona = id => {
  const p = id ? G("personal", id) : {};
  return {
    titulo: id ? "Editar persona" : "Registrar persona",
    valores: { activo: "Sí", empresa: cfg().empresa, ...p },
    campos: [
      { k: "nombre", l: "Nombre completo", req: 1 },
      {
        k: "ci",
        l: "Carnet de identidad",
        ayuda: p.tieneCI
          ? "Ya registrado. Vacío = no cambiar."
          : "Se guarda aparte; sólo lo leen el propietario y quien lo registra.",
        req: id ? 0 : 1,
      },
      { k: "cargo", l: "Cargo", req: 1 },
      { k: "especialidad", l: "Especialidad" },
      { k: "empresa", l: "Empresa" },
      { k: "telefono", l: "Teléfono", t: "tel" },
      { k: "jefe", l: "Responsable de cuadrilla", t: "sel", op: SN },
      { k: "certs", l: "Certificaciones", ancho: 1 },
      { k: "capElec", l: "Capacitación en trabajo eléctrico", t: "sel", op: SN, req: 1 },
      { k: "venceElec", l: "Vence", t: "date" },
      { k: "capAltura", l: "Capacitación en trabajo en altura", t: "sel", op: SN, req: 1 },
      { k: "venceAltura", l: "Vence", t: "date" },
      { k: "activo", l: "Autorizado", t: "sel", op: SN, req: 1 },
    ],
    async guardar(v) {
      if ((v.capElec === "Sí" && !v.venceElec) || (v.capAltura === "Sí" && !v.venceAltura))
        return "Indicar la fecha de vencimiento de cada capacitación.";
      const ci = v.ci;
      delete v.ci;
      const nuevo = id || nid("PER");
      if (ci) await B.encolar(`identidades/${nuevo}`, { ci, tipo: "personal", por: S.uid, en: new Date().toISOString() });
      await guardar("personal", { ...p, ...v, id: nuevo, tieneCI: !!ci || !!p.tieneCI, ciPor: ci ? S.uid : p.ciPor || null });
    },
  };
};

F.jornada = (pid, id) => {
  const j = id ? G("jornadas", id) : { fecha: hoy(), ingreso: hora(), presentes: G("proyectos", pid).cuadrilla || [] };
  return {
    titulo: "Jornada de trabajo",
    valores: j,
    campos: [
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "responsable", l: "Responsable de jornada", req: 1, lista: nomGente() },
      { k: "ingreso", l: "Ingreso", t: "time", req: 1 },
      { k: "inicio", l: "Inicio de actividades", t: "time" },
      { k: "pausa", l: "Pausa", t: "time" },
      { k: "retorno", l: "Retorno", t: "time" },
      { k: "cierre", l: "Cierre", t: "time" },
      { k: "presentes", l: "Personal presente", t: "multi", op: opGente() },
      { k: "ausentes", l: "Personal ausente", t: "multi", op: opGente() },
      { k: "actividades", l: "Actividades ejecutadas", t: "area" },
      { k: "fotos", l: "Foto de la cuadrilla", t: "fotos" },
    ],
    async guardar(v) {
      const orden = ["ingreso", "inicio", "pausa", "retorno", "cierre"].map(k => v[k]).filter(Boolean);
      if (orden.some((h, i) => i && h < orden[i - 1])) return "Las horas no están en orden.";
      if (v.presentes.some(p => v.ausentes.includes(p))) return "Una persona no puede estar presente y ausente.";
      if (v.cierre && !v.actividades) return "Describir las actividades antes de cerrar.";
      const k = id || nid("JOR");
      await subirFotos(v.fotos, { proyectoId: pid, cat: "CUADRILLA", ref: k, desc: "Cuadrilla " + f10(v.fecha) });
      delete v.fotos;
      await guardar("jornadas", { ...(id ? j : {}), ...v, id: k, proyectoId: pid });
    },
  };
};
