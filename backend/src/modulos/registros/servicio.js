/** Guardado de un registro: permisos, reglas de negocio, bitácora y aviso, todo en una transacción. */
import { transaccion } from "../../bd/conexion.js";
import { invalido, noExiste, noPermitido } from "../../config/errores.js";
import { puede } from "../../middleware/sesion.js";
import { COLECCIONES } from "./colecciones.js";
import { REGLAS } from "./reglas/index.js";
import { avisarCambio, tecnicosDe } from "../avisos/servicio.js";
import * as repo from "./repositorio.js";
import { recortar } from "./visibles.js";

const ID = /^[\w.:@+~-]{1,120}$/;
const PROPIOS = /^(creado|actualizado)(En|Por)$/;
const iguales = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const camposCambiados = (antes, ahora) =>
  [...new Set([...Object.keys(antes || {}), ...Object.keys(ahora)])].filter(
    k => !PROPIOS.test(k) && !iguales((antes || {})[k], ahora[k])
  );

export const coleccion = nombre => {
  if (!Object.hasOwn(COLECCIONES, nombre)) throw noExiste("Esa colección no existe.");
  return COLECCIONES[nombre];
};

/** El documento de precios y márgenes sólo lo recibe quien cotiza o calcula. */
const verComercial = u => puede(u, "estimar", "cotizar", "precios", "computo");

export async function listar(col, usuario) {
  coleccion(col);
  const l = await recortar(col, await repo.listar(col, usuario.proyectos), usuario);
  return col === "config" && !verComercial(usuario) ? l.filter(x => x.id !== "comercial") : l;
}

export async function leer(col, id, usuario) {
  const { obra } = coleccion(col);
  const d = await repo.leer(col, id);
  const p = d && (obra === "id" ? d.id : obra && d.proyectoId);
  if (
    !d ||
    (p && usuario.proyectos && !usuario.proyectos.includes(p)) ||
    (col === "config" && id === "comercial" && !verComercial(usuario))
  )
    throw noExiste();
  const [v] = await recortar(col, [d], usuario);
  if (!v) throw noExiste();
  return v;
}

export async function guardar(col, id, datos, usuario, motivo) {
  const h = await transaccion(c => guardarEn(c, col, id, datos, usuario, motivo));
  terminar([h], usuario);
  return h.ahora;
}

/** Avisa a los teléfonos, con todo ya confirmado y sin hacer esperar la respuesta. */
export function terminar(hechos, usuario) {
  for (const h of hechos) if (h.cambio) avisarCambio(h, usuario.id);
}

/** Guarda dentro de una transacción ya abierta. Devuelve { col, antes, ahora, cambio }. */
export async function guardarEn(c, col, id, datos, usuario, motivo) {
  const def = coleccion(col);
  if (!ID.test(id) || !datos || typeof datos !== "object" || Array.isArray(datos) || datos.id !== id)
    throw invalido("El registro no es válido.");
  if (!puede(usuario, ...def.escribe)) throw noPermitido();
  const antes = await repo.leer(col, id, c, true);
  const pid = def.obra === "id" ? id : def.obra ? datos.proyectoId : null;
  if (def.obra && def.obra !== "id") {
    if (!pid) throw invalido("Falta el proyecto del registro.");
    if (antes && antes.proyectoId !== pid) throw invalido("Un registro no puede cambiar de proyecto.");
  }
  if (pid && usuario.proyectos && !usuario.proyectos.includes(pid))
    throw noPermitido("Ese proyecto no está asignado a su usuario.");
  const proyecto = !pid ? null : def.obra === "id" ? antes : await repo.leer("proyectos", pid, c);
  if (pid && def.obra !== "id" && !proyecto) throw invalido("El proyecto del registro no existe.");
  const ahora = {
    ...datos,
    creadoPor: antes?.creadoPor || usuario.id,
    creadoEn: antes?.creadoEn || datos.creadoEn || new Date().toISOString(),
    actualizadoPor: usuario.id,
  };
  const cambios = camposCambiados(antes, ahora);
  if (antes && !cambios.length) return { col, antes, ahora: antes, cambio: false };
  // Con el expediente cerrado, quien cobró todavía puede confirmar que recibió el pago.
  const confirma = col === "gastos" && antes?.estado === "PAGADO" && ahora.estado === "CONFIRMADO";
  if (proyecto?.cerrado && !confirma && !(def.obra === "id" && (!ahora.cerrado || cambios.includes("clienteUid"))))
    throw invalido("El expediente está cerrado. Un administrador puede reabrirlo desde el resumen.");
  // La carga de la demostración crea obras ya avanzadas: sólo el propietario y sólo en proyectos marcados como demo.
  const demo = usuario.propietario && ((proyecto || ahora).demo === true || ahora.demo === true);
  if (REGLAS[col])
    await REGLAS[col]({
      antes: antes || {},
      ahora,
      nuevo: !antes,
      cambios,
      usuario,
      demo,
      proyecto,
      puede: (...p) => puede(usuario, ...p),
      c,
      repo,
    });
  const previos = col === "proyectos" && cambios.includes("cuadrilla") ? await tecnicosDe(id, c) : null;
  await repo.guardar(c, col, id, ahora, usuario.id);
  // A quien entra o sale de la obra se le recarga la pantalla con lo que ahora puede ver.
  if (previos) for (const u of new Set([...previos, ...(await tecnicosDe(id, c))])) await repo.avisar(c, "staff", u);
  await repo.anotar(c, { usuario, col, id, proyecto: pid, cambios: antes ? cambios.slice(0, 40) : ["alta"], motivo });
  await repo.avisar(c, col, id);
  return { col, antes, ahora, cambio: true, previos };
}

/** Sólo se usa para quitar la demostración: en la obra real nada se borra, se anula. */
export async function borrar(col, id, usuario) {
  const def = coleccion(col);
  if (!usuario.propietario) throw noPermitido("Sólo el propietario puede borrar registros.");
  await transaccion(async c => {
    const antes = await repo.leer(col, id, c, true);
    if (!antes) return;
    await repo.borrar(c, col, id);
    await repo.anotar(c, {
      usuario,
      col,
      id,
      proyecto: def.obra === "id" ? id : antes.proyectoId,
      cambios: ["baja"],
      motivo: "Borrado por el propietario",
    });
    await repo.avisar(c, col, id);
  });
}
