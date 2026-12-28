/** Variables de entorno. Es el único archivo que lee process.env. */
import path from "node:path";
import { fileURLToPath } from "node:url";

process.env.TZ ||= "America/La_Paz"; // las fechas de obra («hoy») son las de Bolivia, no las del servidor

const e = process.env;
const si = v => /^(si|sí|true|1)$/i.test(v || "");

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

export const entorno = {
  produccion: e.NODE_ENV === "production",
  puerto: Number(e.PORT) || 3000,
  baseDeDatos: e.DATABASE_URL || "",
  ssl: e.PGSSL === "require" ? { rejectUnauthorized: false } : undefined,
  admin: { correo: e.ADMIN_CORREO || "", clave: e.ADMIN_CLAVE || "", nombre: e.ADMIN_NOMBRE || "Administrador" },
  cargarDemo: si(e.CARGAR_DEMO),
  claveDemo: e.DEMO_CLAVE || "",
  archivos: {
    almacen: e.ALMACEN_ARCHIVOS === "disco" ? "disco" : "bd",
    carpeta: path.resolve(RAIZ, e.CARPETA_ARCHIVOS || "archivos"),
  },
  ia: {
    clave: e.ANTHROPIC_API_KEY || "",
    modelo: e.IA_MODELO || "claude-sonnet-5-6",
    modeloComplejo: e.IA_MODELO_COMPLEJO || "claude-opus-5-6",
  },
  claveExpo: e.EXPO_ACCESS_TOKEN || "", // sólo si en Expo se activa la seguridad reforzada de avisos
  sesionDias: 30,
};
