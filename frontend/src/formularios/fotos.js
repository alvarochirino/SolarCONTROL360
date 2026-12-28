/**
 * Formularios · fotografías.
 */
import { B } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { subirFotos } from "../base/archivos.js";
import { G, S } from "../base/estado.js";
import { esc, num } from "../base/formato.js";
import { puede } from "../base/permisos.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { quien } from "../base/usuarios.js";
import { hoy } from "../servicios/fechas.js";

/* ---------- fotografías ---------- */
F.fotos = (pid, cat) => ({
  titulo: "Agregar fotografías",
  valores: { cat },
  campos: [
    { k: "cat", l: "Etapa", t: "sel", op: T.FOTOS, req: 1 },
    {
      k: "tipo",
      l: "Tipo de evidencia",
      t: "sel",
      op: ["Avance", "Antes", "Después", "Medición", "Daño", "Identificación"],
      def: "Avance",
    },
    { k: "desc", l: "Descripción", ancho: 1, req: 1 },
    { k: "obs", l: "Observaciones", t: "area" },
    { k: "fotos", l: "Fotografías", t: "fotos", req: 1 },
  ],
  async guardar(v) {
    const ids = await subirFotos(v.fotos, { proyectoId: pid, cat: v.cat, tipo: v.tipo, desc: v.desc, obs: v.obs, ref: "" });
    const p = G("proyectos", pid),
      g = ids.map(i => G("fotos", i)).find(f => f && f.lat);
    if (g && !p.lat) await guardar("proyectos", { ...p, lat: g.lat, lon: g.lon });
  },
});

F.foto = id => {
  const f = G("fotos", id),
    src = B.url(f, 0);
  return {
    titulo: f.desc || "Fotografía",
    valores: f,
    intro: `<img class="grande" ${src ? `src="${esc(src)}"` : `data-local="${esc(f.id)}"`} alt="${esc(f.desc)}"><p>${B.fh(f.fecha)} (${esc(f.fechaOrigen || "")}) · ${esc(quien(f.creadoPor))}${f.lat ? ` · <a href="https://www.google.com/maps?q=${+f.lat},${+f.lon}" target="_blank" rel="noopener">${+f.lat}, ${+f.lon}</a>` : " · sin coordenadas"}</p><p class="huella">Original ${num(f.tam / 1024, 0)} KB · SHA-256 ${esc((f.sha256 || "").slice(0, 24))}…</p>${f.anulada ? `<p><b>Anulada:</b> ${esc(f.anulada.motivo)}</p>` : ""}`,
    campos:
      puede("fotos") && f.cat !== "RESPALDOS"
        ? [
            { k: "cat", l: "Etapa", t: "sel", op: T.FOTOS, req: 1 },
            { k: "desc", l: "Descripción", ancho: 1 },
            { k: "obs", l: "Observaciones", t: "area" },
            { k: "cliente", l: "Mostrar al cliente", t: "chk" },
            { k: "motivo", l: "Anular: motivo", ancho: 1, ayuda: "El original no se borra; deja de contar como evidencia" },
          ]
        : [],
    guardar: puede("fotos")
      ? async v => {
          const u = { ...f, cat: v.cat, desc: v.desc, obs: v.obs, cliente: v.cliente };
          if (v.motivo) u.anulada = { por: S.uid, fecha: hoy(), motivo: v.motivo };
          await guardar("fotos", u);
        }
      : null,
  };
};
