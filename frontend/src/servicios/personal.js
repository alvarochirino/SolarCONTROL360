/**
 * Personal, capacitaciones e impedimentos.
 */
import { impedimentos as motivosDeImpedimento } from "@sc360/compartido/expediente.js";
import { G, L } from "../base/estado.js";

const gente = () =>
  L("personal")
    .filter(p => p.activo !== "No")
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

export const opGente = () => gente().map(p => [p.id, p.nombre + (p.cargo ? " · " + p.cargo : "")]);

export const nomP = id => (G("personal", id) || {}).nombre || id || "—";

export const nomGente = () => gente().map(p => p.nombre);

/** Motivos por los que un checklist no se puede autorizar. */
export const impedimentos = c => motivosDeImpedimento(c, id => G("personal", id));
