/** Validaciones y aprobaciones profesionales. */
import { invalido, noPermitido } from "../../../config/errores.js";

const cambio = (a, b) => JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);

const SIN_EFECTO = "Al corregir datos ya revisados, la validación profesional queda sin efecto.";

export function extracciones({ antes, ahora, cambios, puede }) {
  if (ahora.validado && cambios.includes("textos") && !cambio(antes.validado, ahora.validado)) throw invalido(SIN_EFECTO);
  if (ahora.validado && cambio(antes.validado, ahora.validado)) {
    if (!puede("validar_extraccion")) throw noPermitido("La validación la hace un profesional responsable.");
    if (!ahora.validado.nombre || !ahora.validado.registro)
      throw invalido("La validación necesita nombre y registro profesional.");
  } else if (!puede("documentos")) throw noPermitido();
}

export function inspecciones({ antes, ahora, puede }) {
  const a = antes.techo?.validacion, b = ahora.techo?.validacion; // prettier-ignore
  if (b && !cambio(a, b) && cambio({ ...antes.techo, validacion: 0 }, { ...ahora.techo, validacion: 0 }))
    throw invalido(SIN_EFECTO);
  if (b && cambio(a, b)) {
    if (!puede("validar_techo")) throw noPermitido("La validación estructural la hace el director técnico.");
    if (!b.nombre || !b.registro || !b.sustento || !b.doc)
      throw invalido("La validación estructural necesita profesional, registro, sustento y documento.");
  } else if (!puede("inspeccion")) throw noPermitido();
}

export function computos({ antes, ahora, cambios, demo, puede }) {
  if (demo) return;
  const otros = cambios.filter(k => k !== "sinCompras");
  if (cambios.includes("sinCompras") && !puede("compra_crear")) throw noPermitido();
  if (!otros.length) return;
  if (antes.aprobado && ahora.aprobado) throw invalido("El cómputo está aprobado. Crear una versión nueva para modificarlo.");
  if (antes.aprobado && !((ahora.version || 1) > (antes.version || 1)))
    throw invalido("Para modificar un cómputo aprobado se crea una versión nueva.");
  if (ahora.aprobado) {
    if (!puede("aprobar_computo")) throw noPermitido("El cómputo lo aprueba la dirección.");
    if (!ahora.diseno) throw invalido("Primero se aprueba el diseño definitivo.");
    if (!ahora.congelado?.length) throw invalido("El cómputo aprobado necesita sus materiales.");
    return;
  }
  if (ahora.diseno && cambios.includes("dis") && !cambio(antes.diseno, ahora.diseno))
    throw invalido("Al cambiar el diseño, su aprobación queda sin efecto.");
  if (ahora.diseno && cambio(antes.diseno, ahora.diseno)) {
    if (!puede("diseno")) throw noPermitido("El diseño lo aprueba el director técnico.");
  } else if (!puede("computo")) throw noPermitido();
}
