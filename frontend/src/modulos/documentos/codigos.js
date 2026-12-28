/**
 * Lectura de códigos QR y de barras.
 */
import { B } from "../../enlaces.js";
import { L } from "../../base/estado.js";
import { aviso } from "../../base/interfaz.js";
import { A } from "../../base/registro.js";
import { lib } from "./librerias.js";

/* ---------- QR y códigos de barras ---------- */
export async function codigo(f) {
  let t = null;
  try {
    if ("BarcodeDetector" in window) {
      const r = await new BarcodeDetector().detect(await createImageBitmap(f));
      t = r[0] && r[0].rawValue;
    }
  } catch {}
  if (!t)
    try {
      const ZXing = await lib("zxing");
      const u = URL.createObjectURL(f);
      t = (await new ZXing.BrowserMultiFormatReader().decodeFromImageUrl(u)).getText();
      URL.revokeObjectURL(u);
    } catch {}
  return t;
}

A.escanear = pid => {
  const i = document.createElement("input");
  i.type = "file";
  i.accept = "image/*";
  i.setAttribute("capture", "environment");
  i.onchange = async () => {
    const f = i.files[0];
    if (!f) return;
    aviso("Leyendo código…");
    const t = await codigo(f);
    if (!t) return aviso("No se encontró un código legible. Acercar la cámara y evitar reflejos.", 1);
    const e = L("equipos").find(q => q.serie === t);
    if (e) {
      aviso("Equipo registrado");
      B.abrir("equipo", [e.proyectoId, e.id]);
    } else if (pid) B.abrir("equipo", [pid, "", t]);
    else aviso("Serie no registrada: " + t, 1);
  };
  i.click();
};
