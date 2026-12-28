/** Identifica a la persona en cada pedido y ofrece los controles de acceso de las rutas. */
import { DATOS } from "@sc360/compartido/datos.js";
import { ErrorApi, noPermitido } from "../config/errores.js";
import { identificar } from "../modulos/sesion/servicio.js";

export const COOKIE = "sc360_sesion";

export const leerCookie = req => {
  const c = (req.headers.cookie || "").split(/;\s*/).find(x => x.startsWith(COOKIE + "="));
  return c ? decodeURIComponent(c.slice(COOKIE.length + 1)) : "";
};

/** Identificador de la sesión: cookie en el navegador, encabezado Authorization en la app móvil. */
export const leerToken = req => (/^Bearer ([\w-]{20,200})$/.exec(req.get("authorization") || "") || [])[1] || leerCookie(req);

export async function cargarUsuario(req, _res, next) {
  const t = leerToken(req);
  req.usuario = t ? await identificar(t) : null;
  next();
}

/** Los pedidos que cambian datos deben venir de la aplicación, no de un formulario de otro sitio. */
export function soloDesdeLaApp(req, _res, next) {
  if (!["GET", "HEAD"].includes(req.method) && req.get("x-sc360") !== "1") throw noPermitido("Pedido no reconocido.");
  next();
}

export function conSesion(req, _res, next) {
  if (!req.usuario) throw new ErrorApi(401, "sin_sesion", "Inicie sesión para continuar.");
  next();
}

export function soloEquipo(req, _res, next) {
  if (!req.usuario) throw new ErrorApi(401, "sin_sesion", "Inicie sesión para continuar.");
  if (req.usuario.tipo !== "EQUIPO") throw noPermitido();
  if (req.usuario.debeCambiar) throw new ErrorApi(403, "debe_cambiar", "Primero debe cambiar su contraseña temporal.");
  next();
}

export function soloPropietario(req, _res, next) {
  if (!req.usuario?.propietario) throw noPermitido("Sólo el propietario puede hacer esto.");
  next();
}

/** ¿El perfil de esta persona tiene alguno de estos permisos? (compartido/src/datos/roles.js) */
export const puede = (u, ...permisos) => {
  const p = (DATOS.ROLES[u.rol] || DATOS.ROLES.CONSULTA)[1];
  return p === "*" || p.split(" ").some(x => x && permisos.includes(x));
};
