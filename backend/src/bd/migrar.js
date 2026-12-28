/** Aplica, en orden y una sola vez, los archivos de base-de-datos/migraciones. */
import fs from "node:fs/promises";
import path from "node:path";
import { RAIZ } from "../config/entorno.js";
import { transaccion } from "./conexion.js";

export async function migrar() {
  const carpeta = path.join(RAIZ, "base-de-datos/migraciones");
  const archivos = (await fs.readdir(carpeta)).filter(f => f.endsWith(".sql")).sort();
  return transaccion(async c => {
    await c.query("SELECT pg_advisory_xact_lock(360360)"); // si arrancan dos copias, una espera a la otra
    await c.query(
      "CREATE TABLE IF NOT EXISTS public.migraciones (archivo text PRIMARY KEY, aplicada_en timestamptz NOT NULL DEFAULT now())"
    );
    const hechas = new Set((await c.query("SELECT archivo FROM public.migraciones")).rows.map(r => r.archivo));
    const nuevas = archivos.filter(f => !hechas.has(f));
    for (const f of nuevas) {
      await c.query(await fs.readFile(path.join(carpeta, f), "utf8"));
      await c.query("INSERT INTO public.migraciones (archivo) VALUES ($1)", [f]);
      console.log("Migración aplicada:", f);
    }
    return nuevas.length;
  });
}
