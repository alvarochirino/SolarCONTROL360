/**
 * Nombres de las personas que hicieron cada registro.
 */
import { puede } from "./permisos.js";
import { api } from "../api/index.js";
import { S } from "./estado.js";
import { pintar } from "./interfaz.js";

/* ---------- nombres de usuarios ---------- */
export async function nombrar(ids) {
  ids = [...new Set(ids)].filter(i => i && !S.nombres[i]);
  if (!ids.length) return;
  try {
    const p = await api.usuarios.nombres(ids);
    ids.forEach(i => (S.nombres[i] = p[i] || "Usuario"));
    pintar();
  } catch {}
}

export const quien = id => {
  if (!id) return "—";
  if (!S.nombres[id]) {
    S.falta = S.falta || new Set();
    S.falta.add(id);
  }
  return S.nombres[id] || "Usuario";
};

/** Cuentas de acceso: todas para el propietario; las de clientes para quien publica portales. */
export async function leerCuentas() {
  try {
    if (S.owner) {
      S.cuentas = await api.usuarios.listar();
      S.cuentas.forEach(c => (S.nombres[c.id] = c.nombre));
      S.clientes = S.cuentas.filter(c => c.tipo === "CLIENTE" && c.activo);
    } else if (puede("portal")) S.clientes = await api.usuarios.clientes();
    pintar();
  } catch {}
}
