/** Une el motor con el teléfono y ofrece los datos a las pantallas. */
import Constants from "expo-constants";
import { useSyncExternalStore } from "react";
import { almacen } from "./almacen";
import { crearApi } from "./api";
import { archivos, enviarArchivo } from "./archivos";
import { crearMotor } from "./motor";

export const extra = Constants.expoConfig?.extra || {};
export const api = crearApi({ enviarArchivo });
export const motor = crearMotor({ almacen, api, archivos });

export const useEstado = () => useSyncExternalStore(motor.suscribir, motor.leer, motor.leer);
export const useVista = () => useSyncExternalStore(motor.suscribir, motor.vista, motor.vista);
/** La obra elegida. */
export const useObra = () => {
  const { obra } = useEstado();
  return useVista().proyectos.find(p => p.id === obra) || null;
};
/** De dónde se muestra una foto: del teléfono si todavía no se envió, o del servidor. */
export const fuente = (f, mini) => {
  const l = mini ? f.mini || f.local : f.local;
  if (l) return { uri: l };
  const id = (mini && f.thumbId) || f.assetId;
  return id ? api.imagen(id) : null;
};
/** Envíos de una lista de fotos o PDF ya preparados. */
export const adjuntos = (l, { proyectoId, ref, desc, cat = "RESPALDOS", tipo = "Respaldo de gasto" }) =>
  (l || []).map(({ pdf, ...a }) => ({
    tipo: "archivo",
    col: pdf ? "documentos" : "fotos",
    titulo: (pdf ? "PDF · " : "Foto · ") + desc,
    datos: {
      ...a,
      proyectoId,
      ref,
      desc,
      cat,
      tipo,
      fecha: new Date().toISOString(),
      fechaOrigen: "App móvil",
      lat: null,
      lon: null,
    },
  }));
