/** Autorización de trabajo y actas firmadas. */
import { impedimentos } from "@sc360/compartido/expediente.js";
import { invalido, noPermitido } from "../../../config/errores.js";

export async function seguridad({ antes, ahora, demo, puede, c, repo }) {
  if (antes.autorizado) throw invalido("El checklist ya fue autorizado. Crear uno nuevo si cambian las condiciones.");
  if (!ahora.autorizado) {
    if (!puede("seguridad")) throw noPermitido();
    return;
  }
  if (!puede("seg_autorizar")) throw noPermitido("El trabajo lo autoriza el responsable de seguridad.");
  if (demo) return;
  const gente = new Map();
  for (const id of ahora.presentes || []) gente.set(id, await repo.leer("personal", id, c));
  const b = impedimentos(ahora, id => gente.get(id));
  if (b.length) throw invalido("No se autoriza: " + b.join("; "));
}

export function actas({ antes, ahora, nuevo, cambios, puede }) {
  if (nuevo) {
    if (!puede("actas")) throw noPermitido();
    return;
  }
  if (antes.anulada) throw invalido("El acta está anulada.");
  if (cambios.some(k => !["firmas", "nombres", "anulada"].includes(k)))
    throw invalido("El contenido de un acta emitida no se modifica.");
  if (ahora.anulada && !puede("actas")) throw noPermitido();
  for (const k in antes.firmas || {})
    if (antes.firmas[k] && (antes.firmas[k] !== ahora.firmas?.[k] || (antes.nombres?.[k] || "") !== (ahora.nombres?.[k] || "")))
      throw invalido("Una firma registrada no se reemplaza.");
}
