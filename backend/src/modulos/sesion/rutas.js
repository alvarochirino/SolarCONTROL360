import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { entorno } from "../../config/entorno.js";
import { COOKIE, conSesion, leerToken } from "../../middleware/sesion.js";
import { cambiarClave, entrar, salir } from "./servicio.js";

export const rutasSesion = Router();
const opciones = { httpOnly: true, sameSite: "lax", secure: entorno.produccion, path: "/" };
const limite = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { codigo: "limite", mensaje: "Demasiados intentos. Espere unos minutos." },
});

rutasSesion.get("/", (req, res) => res.json({ usuario: req.usuario || null }));

rutasSesion.post("/", limite, async (req, res) => {
  const token = await entrar(req.body.correo, req.body.clave, req.get("user-agent"));
  if (req.get("x-sc360-app") === "movil") return res.json({ token }); // la app lo guarda cifrado; no usa cookies
  res.cookie(COOKIE, token, { ...opciones, maxAge: entorno.sesionDias * 864e5 }).json({ ok: true });
});

rutasSesion.delete("/", async (req, res) => {
  const t = leerToken(req);
  if (t) await salir(t);
  res.clearCookie(COOKIE, opciones).json({ ok: true });
});

rutasSesion.put("/clave", conSesion, limite, async (req, res) => {
  await cambiarClave(req.usuario, req.body.actual, req.body.nueva, leerToken(req));
  res.json({ ok: true });
});
