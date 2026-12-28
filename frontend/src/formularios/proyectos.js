/**
 * Formularios · proyecto, identificación, trámite y cierre.
 */
import { bloqueosCierreObra } from "@sc360/compartido/expediente.js";
import { B } from "../enlaces.js";
import { api } from "../api/index.js";
import { De, G, L, S } from "../base/estado.js";
import { aviso } from "../base/interfaz.js";
import { A, F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { cfg } from "../servicios/configuracion.js";
import { ctx } from "../servicios/expediente.js";
import { hoy } from "../servicios/fechas.js";
import { nomGente, opGente } from "../servicios/personal.js";

/* ---------- proyectos ---------- */
F.proyecto = id => {
  const p = id ? G("proyectos", id) : null;
  return {
    titulo: p ? "Datos del proyecto" : "Nuevo proyecto",
    valores: p || { tipo: "On-grid", codigo: sigCodigo(), municipio: "Santa Cruz de la Sierra" },
    campos: [
      { k: "codigo", l: "Código único", req: 1 },
      { k: "cliente", l: "Nombre del cliente", req: 1 },
      { k: "telefono", l: "Teléfono", t: "tel" },
      { k: "direccion", l: "Dirección del inmueble", req: 1, ancho: 1 },
      { k: "municipio", l: "Municipio" },
      {
        k: "zona",
        l: "Zona",
        lista: (cfg().zonas || []).map(z => z.nombre),
        ayuda: "Define qué teléfonos de emergencia se muestran",
      },
      {
        k: "gps",
        l: "Ubicación GPS",
        ancho: 1,
        ayuda: "Pegar latitud, longitud o el enlace completo de Google Maps. También se toma de las fotos que traen ubicación.",
        def: p && p.lat ? `${p.lat}, ${p.lon}` : "",
      },
      { k: "tipo", l: "Tipo de instalación", t: "sel", op: ["On-grid", "Híbrida", "Off-grid"], req: 1 },
      { k: "kwp", l: "Potencia proyectada", u: "kWp", t: "num" },
      { k: "inversor", l: "Marca y modelo del inversor" },
      { k: "panel", l: "Marca y modelo del panel" },
      { k: "bateria_kwh", l: "Almacenamiento", u: "kWh", t: "num", ayuda: "Vacío o 0 si no lleva baterías" },
      { k: "tension", l: "Tensión del sistema" },
      { k: "responsable", l: "Responsable técnico", lista: nomGente() },
      { k: "registro", l: "Registro profesional del responsable" },
      { k: "supervisor", l: "Supervisor de obra", lista: nomGente() },
      { k: "fecha_insp", l: "Fecha de inspección", t: "date" },
      { k: "inicio", l: "Inicio programado", t: "date" },
      { k: "fin", l: "Conclusión estimada", t: "date" },
      { k: "cuadrilla", l: "Cuadrilla asignada (sus técnicos verán esta obra en el teléfono)", t: "multi", op: opGente() },
    ],
    async guardar(v) {
      if (L("proyectos").some(q => q.codigo === v.codigo && q.id !== id)) return "Ese código ya existe en otro proyecto.";
      if (v.inicio && v.fin && v.fin < v.inicio) return "La conclusión no puede ser anterior al inicio.";
      const g = coord(v.gps);
      if (v.gps && !g) return "No se reconoce la ubicación. Usar el formato -17.7833, -63.1821.";
      delete v.gps;
      const nuevo = id || "P" + Date.now().toString(36);
      await guardar("proyectos", { ...(p || {}), ...v, id: nuevo, lat: g ? g[0] : null, lon: g ? g[1] : null });
      if (!id) location.hash = "p-" + nuevo + "-resumen";
    },
  };
};

export function coord(t) {
  if (!t) return null;
  const m = String(t).match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || String(t).match(/(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const a = +m[1],
    b = +m[2];
  return Math.abs(a) <= 90 && Math.abs(b) <= 180 ? [a, b] : null;
}

function sigCodigo() {
  const a = new Date().getFullYear(),
    n = L("proyectos")
      .map(p => (String(p.codigo).match(new RegExp(`^SC-${a}-(\\d+)`)) || [])[1])
      .filter(Boolean)
      .map(Number);
  return `SC-${a}-${String(Math.max(0, ...n) + 1).padStart(3, "0")}`;
}

F.identcli = id => ({
  titulo: "Identificación del cliente",
  intro: "Este dato se guarda aparte. Sólo lo leen el propietario de la plataforma y quien lo registró.",
  campos: [{ k: "ci", l: "Número de identificación (CI o NIT)", req: 1 }],
  async guardar(v) {
    await B.encolar(`identidades/C-${id}`, { ci: v.ci, tipo: "cliente", por: S.uid, en: new Date().toISOString() });
    await guardar("proyectos", { ...G("proyectos", id), tieneCI: true, ciPor: S.uid });
  },
});

A.verci = async clave => {
  if (!S.owner) return aviso("Sólo el propietario puede ver identificaciones.", 1);
  const d = await api.identidades.leer(clave);
  aviso(d ? "Identificación: " + d.ci : "No hay identificación registrada");
};

F.cre = id => {
  const p = G("proyectos", id),
    a = p.autoriza_cre || {};
  return {
    titulo: "Trámite ante la distribuidora",
    intro: "Registrar sólo lo que consta en un documento emitido por la distribuidora.",
    valores: { ap: p.aprobacion_cre, ref: a.ref, fecha: a.fecha },
    campos: [
      { k: "ap", l: "Referencia de aprobación del proyecto" },
      {
        k: "ref",
        l: "Referencia de autorización de conexión",
        ayuda: "Sin esta referencia no se puede hacer la puesta en marcha con conexión a red",
      },
      { k: "fecha", l: "Fecha de la autorización", t: "date" },
    ],
    async guardar(v) {
      if (!!v.ref !== !!v.fecha) return "La autorización necesita referencia y fecha.";
      await guardar("proyectos", {
        ...p,
        aprobacion_cre: v.ap,
        autoriza_cre: v.ref ? { ref: v.ref, fecha: v.fecha, por: S.uid } : null,
      });
    },
  };
};

A.cerrarproy = async id => {
  const x = ctx(id),
    r = Object.fromEntries(["gastos", "herramientas", "incidentes", "danos", "preventivos", "pedidos"].map(k => [k, De(k, id)])),
    b = bloqueosCierreObra(x, r);
  if (b.length) return aviso("No se puede cerrar: " + b.join("; "), 1);
  await guardar("proyectos", { ...x.p, cerrado: { por: S.uid, fecha: hoy() } });
  aviso("Expediente cerrado");
};

F.reabrir = id => ({
  titulo: "Reabrir expediente",
  campos: [{ k: "motivo", l: "Motivo", t: "area", req: 1 }],
  async guardar(v) {
    if (S.rol !== "ADMIN") return "Sólo un administrador puede reabrir.";
    const p = G("proyectos", id);
    await guardar(
      "proyectos",
      { ...p, cerrado: null, reaperturas: [...(p.reaperturas || []), { por: S.uid, fecha: hoy(), motivo: v.motivo }] },
      v.motivo
    );
  },
});
