/** Avisos en vivo (Server-Sent Events): dicen qué registro cambió, nunca su contenido. */
import pg from "pg";
import { Router } from "express";
import { entorno } from "../../config/entorno.js";
import { conSesion } from "../../middleware/sesion.js";
import { CLAVE_AVISO } from "../registros/repositorio.js";

const abiertas = new Set();
const DEL_CLIENTE = ["portal", "entrada"];

/** Escucha los avisos de PostgreSQL; funciona también con varias copias del servidor. */
export async function escucharCambios() {
  const c = new pg.Client({ connectionString: entorno.baseDeDatos, ssl: entorno.ssl, keepAlive: true });
  let caido = false;
  const reintentar = e => {
    if (caido) return;
    caido = true;
    console.warn("Avisos en vivo: se reconecta.", e?.message || "");
    c.end().catch(() => {});
    setTimeout(() => escucharCambios().catch(() => {}), 3000).unref();
  };
  c.on("error", reintentar);
  c.on("end", reintentar);
  c.on("notification", m => {
    const { col, id } = JSON.parse(m.payload);
    for (const { res, usuario } of abiertas)
      if (col === "staff" && id === usuario.id)
        res.write('data: {"todo":1}\n\n'); // cambió su perfil o sus obras
      else if (
        col === "noticias" ||
        (usuario.tipo === "EQUIPO" ? col !== "portal" : DEL_CLIENTE.includes(col) && id === usuario.id)
      )
        res.write(`data: ${m.payload}\n\n`);
  });
  try {
    await c.connect();
    await c.query("LISTEN " + CLAVE_AVISO);
    for (const { res } of abiertas) res.write('data: {"todo":1}\n\n'); // pudo perderse algo mientras no había conexión
  } catch (e) {
    reintentar(e);
  }
}

export const cerrarEventos = () => abiertas.forEach(({ res }) => res.end());

export const rutasEventos = Router();
rutasEventos.get("/", conSesion, (req, res) => {
  res.set({ "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" });
  res.flushHeaders();
  res.write("retry: 4000\n\n");
  const s = { res, usuario: req.usuario }, latido = setInterval(() => res.write(": .\n\n"), 25000); // prettier-ignore
  // Se renueva cada media hora para volver a comprobar la sesión y el perfil.
  const fin = setTimeout(() => res.end(), 30 * 60 * 1000);
  abiertas.add(s);
  res.on("close", () => {
    clearInterval(latido);
    clearTimeout(fin);
    abiertas.delete(s);
  });
});
