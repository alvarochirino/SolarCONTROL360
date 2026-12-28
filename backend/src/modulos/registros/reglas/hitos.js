/** Inicio, validación y reapertura de hitos: mismas compuertas que muestra la aplicación. */
import { contextoDeObra, idHito } from "@sc360/compartido/expediente.js";
import { DATOS } from "@sc360/compartido/datos.js";
import { NUCLEO } from "@sc360/compartido/nucleo.js";
import { invalido, noPermitido } from "../../../config/errores.js";

const SERIES = {
  fotos: "fotos",
  compras: "compras",
  segs: "seguridad",
  lotos: "loto",
  pruebas: "pruebas",
  obs: "observaciones",
  cambios: "cambios",
  actas: "actas",
  hitos: "hitos",
};
const ESTADOS = ["PENDIENTE", "INICIADO", "CONCLUIDO", "VALIDADO"];
const UNICOS = { ext: "extracciones", insp: "inspecciones", comp: "computos" };

/** Día de obra en que se hizo el registro: puede llegar después si el teléfono estaba sin conexión. */
const diaDe = iso => {
  const d = new Date(iso);
  return isNaN(d) || d > Date.now() + 6e5
    ? NUCLEO.hoy()
    : [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, "0")).join("-");
};

export async function contexto(c, repo, proyecto, dia) {
  const r = {};
  for (const k in SERIES) r[k] = await repo.deProyecto(SERIES[k], proyecto.id, c);
  for (const k in UNICOS) r[k] = await repo.leer(UNICOS[k], proyecto.id, c);
  const g = await repo.leer("config", "general", c);
  return contextoDeObra(proyecto, r, (g || {}).pesos, dia);
}

export async function hitos({ antes, ahora, demo, proyecto, puede, c, repo }) {
  const h = DATOS.HITOS[ahora.n - 1];
  if (!h || ahora.id !== idHito(proyecto.id, ahora.n)) throw invalido("Ese hito no existe.");
  if (!ESTADOS.includes(ahora.estado)) throw invalido("El hito no tiene un estado válido.");
  if (ahora.pct < 0 || ahora.pct > 100) throw invalido("El avance va de 0 a 100.");
  const validaba = antes.estado === "VALIDADO", valida = ahora.estado === "VALIDADO"; // prettier-ignore
  if ((validaba || valida) && !puede("hito_validar")) throw noPermitido("Un hito lo valida o lo reabre el supervisor.");
  if (!validaba && !valida && !puede("hito_avance")) throw noPermitido();
  if (demo) return;
  if (valida && !validaba) {
    if (antes.estado !== "CONCLUIDO") throw invalido("El hito debe estar concluido.");
    const b = NUCLEO.bloqueosCierre(ahora.n, await contexto(c, repo, proyecto, diaDe(ahora.actualizadoEn)));
    if (b.length) throw invalido("No se puede validar: " + b.join("; "));
  } else if (validaba && !valida) {
    const post = (await repo.deProyecto("hitos", proyecto.id, c)).filter(
      o => o.estado === "VALIDADO" && DATOS.HITOS[o.n - 1].dep.includes(ahora.n)
    );
    if (post.length) throw invalido("Primero reabrir los hitos que dependen de éste: " + post.map(o => o.n).join(", "));
  } else if (["INICIADO", "CONCLUIDO"].includes(ahora.estado) && !["INICIADO", "CONCLUIDO"].includes(antes.estado)) {
    const b = NUCLEO.bloqueosInicio(ahora.n, await contexto(c, repo, proyecto, diaDe(ahora.actualizadoEn)));
    if (b.length) throw invalido("No se puede iniciar: " + b[0]);
  }
}
