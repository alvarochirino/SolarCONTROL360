/** Configuración, perfiles, proyectos, existencias y cotizaciones. */
import { DATOS } from "@sc360/compartido/datos.js";
import { bloqueosCierreObra } from "@sc360/compartido/expediente.js";
import { NUCLEO } from "@sc360/compartido/nucleo.js";
import { invalido, noPermitido } from "../../../config/errores.js";
import { contexto } from "./hitos.js";

/** Un código no se repite aunque dos personas lo guarden a la vez: la segunda espera y se rechaza. */
async function unico(c, tabla, campo, valor, id, mensaje) {
  const v = String(valor || "").trim();
  if (!v) return;
  await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`${tabla}.${campo}`]);
  const { rowCount } = await c.query(
    `SELECT 1 FROM obra.${tabla} WHERE lower(trim(datos ->> '${campo}')) = lower($1) AND id <> $2 LIMIT 1`,
    [v, id]
  );
  if (rowCount) throw invalido(mensaje);
}

export function configuracion({ ahora, puede }) {
  if (!["general", "comercial"].includes(ahora.id)) throw invalido("Esa configuración no existe.");
  if (!puede(ahora.id === "comercial" ? "precios" : "config")) throw noPermitido();
}

export function staff({ ahora, usuario }) {
  if (!usuario.propietario) throw noPermitido("Sólo el propietario asigna perfiles.");
  if (!DATOS.ROLES[ahora.rol]) throw invalido("Ese perfil no existe.");
}

// Quién puede cambiar cada dato del proyecto; los que no figuran piden «proyectos».
const CAMPOS = {
  clienteUid: ["portal"],
  pro: ["proyectos", "documentos"],
  kwp: ["proyectos", "documentos"],
  bateria_kwh: ["proyectos", "documentos"],
  lat: ["proyectos", "fotos", "inspeccion", "hito_avance"],
  lon: ["proyectos", "fotos", "inspeccion", "hito_avance"],
};

const PENDIENTES = ["gastos", "herramientas", "incidentes", "danos", "preventivos", "pedidos"];

export async function proyectos({ antes, ahora, nuevo, cambios, usuario, demo, puede, c, repo }) {
  if (nuevo) {
    if (!puede("proyectos")) throw noPermitido();
    if (!ahora.cliente) throw invalido("Falta el cliente.");
    if (ahora.cerrado && !demo) throw invalido("Un expediente nuevo no puede crearse cerrado.");
  }
  if (cambios.includes("codigo"))
    await unico(c, "proyectos", "codigo", ahora.codigo, ahora.id, "Ese código ya existe en otro proyecto.");
  if (nuevo) return;
  for (const k of cambios)
    if (!puede(...(CAMPOS[k] || ["proyectos"]))) throw noPermitido(`Su perfil no puede cambiar «${k}» del proyecto.`);
  if (antes.cerrado && !ahora.cerrado && usuario.rol !== "ADMIN") throw noPermitido("Sólo un administrador puede reabrir.");
  if (demo) return;
  if (cambios.includes("pro") && (await repo.leer("extracciones", ahora.id, c))?.validado)
    throw invalido("Los datos presentados tienen validación profesional: al corregirlos se deja sin efecto.");
  if (!antes.cerrado && ahora.cerrado) {
    const r = {};
    for (const k of PENDIENTES) r[k] = await repo.deProyecto(k, ahora.id, c);
    const b = bloqueosCierreObra(await contexto(c, repo, antes, NUCLEO.hoy()), r);
    if (b.length) throw invalido("No se puede cerrar: " + b.join("; "));
  }
}

export async function equipos({ ahora, cambios, demo, c }) {
  if (!demo && cambios.includes("serie"))
    await unico(c, "equipos", "serie", ahora.serie, ahora.id, `La serie ${ahora.serie} ya está registrada.`);
}

/** Las existencias son la suma de los movimientos: una corrección es otro movimiento. */
export function movimientos({ nuevo, ahora }) {
  if (!nuevo) throw invalido("Un movimiento de almacén no se modifica: registre la corrección.");
  if (!ahora.cod || !Number.isFinite(ahora.cant) || !ahora.cant) throw invalido("El movimiento necesita material y cantidad.");
}

export async function estimaciones({ antes, ahora, cambios, puede, c }) {
  if ((antes.numero || ahora.numero || ["COTIZADA", "PROYECTO"].includes(ahora.estado)) && !puede("cotizar"))
    throw noPermitido("Las cotizaciones las emite la oficina.");
  if (antes.numero && ahora.numero !== antes.numero) throw invalido("El número de una cotización no cambia.");
  if (cambios.includes("numero"))
    await unico(c, "estimaciones", "numero", ahora.numero, ahora.id, `El número ${ahora.numero} ya está usado. Vuelva a emitir.`);
}
