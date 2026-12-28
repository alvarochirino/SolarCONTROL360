/**
 * Respuestas de la auditoría de techo que generan duda estructural.
 */

export const TECHO = {
  // campos con respuestas que generan duda estructural
  estados: ["Bueno", "Regular", "Malo", "No verificado"],
  grados: ["No", "Leve", "Moderada", "Severa"],
  dictamen: [
    ["APTO", "Apto para instalación"],
    ["APTO_OBS", "Apto con observaciones"],
    ["INTERVENCION", "Requiere intervención"],
    ["NO_APTO", "No apto"],
  ],
};
