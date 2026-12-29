/**
 * Permisos del perfil en la interfaz. El servidor los vuelve a comprobar.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { G, S } from "./estado.js";
import { aviso } from "./interfaz.js";

/* ---------- permisos ---------- */
export const puede = a => {
  const p = (T.ROLES[S.rol] || T.ROLES.CONSULTA)[1];
  return p === "*" || p.split(" ").includes(a);
};

export const exige = a => {
  if (puede(a)) return true;
  aviso(`El perfil «${T.ROLES[S.rol][0]}» no puede hacer esto.`, 1);
  return false;
};

export const veProyecto = p => {
  if (S.rolReal === "TECNICO") return true; // el servidor sólo le entrega sus obras
  const f = G("staff", S.uid);
  return S.owner || !f || !f.proyectos || !f.proyectos.length || f.proyectos.includes(p.id);
};
