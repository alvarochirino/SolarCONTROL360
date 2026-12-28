/** Contraseñas (scrypt) e identificadores de sesión. */
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derivar = promisify(scrypt);
const OPCIONES = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function cifrar(clave) {
  const sal = randomBytes(16);
  return `scrypt$${sal.toString("base64")}$${(await derivar(clave, sal, 32, OPCIONES)).toString("base64")}`;
}

export async function coincide(clave, guardada) {
  const [, sal, hash] = String(guardada).split("$");
  if (!hash) return false;
  const h = Buffer.from(hash, "base64");
  return timingSafeEqual(h, await derivar(String(clave), Buffer.from(sal, "base64"), h.length, OPCIONES));
}

export const nuevoToken = () => randomBytes(32).toString("base64url");
export const huella = t => createHash("sha256").update(t).digest("hex");

/** Devuelve el motivo por el que una contraseña no sirve, o vacío. */
export const claveDebil = c =>
  typeof c !== "string" || c.length < 10
    ? "La contraseña debe tener al menos 10 caracteres."
    : c.length > 200
      ? "La contraseña es demasiado larga."
      : "";
