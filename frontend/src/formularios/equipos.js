/**
 * Formularios · equipos.
 */
import { subirFotos } from "../base/archivos.js";
import { G, L, S } from "../base/estado.js";
import { esc, f10, nid } from "../base/formato.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { hoy } from "../servicios/fechas.js";

F.equipo = (pid, id, serie) => {
  const e = id ? G("equipos", id) : { serie: serie || "", estado: "Recibido", fechaRec: hoy() };
  return {
    titulo: id ? "Equipo " + e.serie : "Registrar equipo",
    valores: e,
    intro: id && e.historial ? `<ul>${e.historial.map(h => `<li>${f10(h.f)} · ${esc(h.t)}</li>`).join("")}</ul>` : "",
    campos: [
      {
        k: "tipo",
        l: "Tipo",
        t: "sel",
        op: ["Panel solar", "Inversor", "Batería", "Medidor", "Sistema de monitoreo", "Protección", "Equipo auxiliar"],
        req: 1,
      },
      { k: "serie", l: "Número de serie", req: 1 },
      { k: "fabricante", l: "Fabricante" },
      { k: "marca", l: "Marca", req: 1 },
      { k: "modelo", l: "Modelo", req: 1 },
      { k: "potencia", l: "Potencia", u: "W o kW" },
      { k: "capacidad", l: "Capacidad" },
      { k: "fechaFab", l: "Fabricación", t: "date" },
      { k: "fechaRec", l: "Recepción", t: "date" },
      { k: "proveedor", l: "Proveedor" },
      { k: "garantia", l: "Garantía", u: "meses", t: "num" },
      { k: "ubicacion", l: "Ubicación" },
      {
        k: "estado",
        l: "Estado",
        t: "sel",
        op: ["Recibido", "Instalado", "Dañado", "En garantía", "Reemplazado", "Retirado"],
        req: 1,
      },
      { k: "fotos", l: "Foto de la placa", t: "fotos" },
    ],
    async guardar(v) {
      const o = L("equipos").find(q => q.serie === v.serie && q.id !== id);
      if (o) return `La serie ya está registrada en ${(G("proyectos", o.proyectoId) || {}).codigo || "otro proyecto"}.`;
      const k = id || nid("EQP");
      await subirFotos(v.fotos, { proyectoId: pid, cat: "MATERIALES", ref: k, desc: "Placa " + v.serie, tipo: "Identificación" });
      delete v.fotos;
      const h = [...(e.historial || [])];
      if (!id || e.estado !== v.estado) h.push({ f: hoy(), t: v.estado, por: S.uid });
      await guardar("equipos", { ...e, ...v, id: k, proyectoId: pid, historial: h });
    },
  };
};
