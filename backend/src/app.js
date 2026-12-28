/** Aplicación Express: seguridad, API y archivos del frontend. */
import fs from "node:fs";
import path from "node:path";
import compression from "compression";
import express from "express";
import helmet from "helmet";
import { consulta } from "./bd/conexion.js";
import { entorno, RAIZ } from "./config/entorno.js";
import { noExiste } from "./config/errores.js";
import { errores } from "./middleware/errores.js";
import { cargarUsuario, soloDesdeLaApp, soloEquipo } from "./middleware/sesion.js";
import { rutasArchivos } from "./modulos/archivos/rutas.js";
import { rutasAsistente } from "./modulos/asistente/rutas.js";
import { rutasDispositivos } from "./modulos/avisos/rutas.js";
import { rutasBitacora } from "./modulos/bitacora/rutas.js";
import { rutasEventos } from "./modulos/eventos/rutas.js";
import { rutasIdentidades } from "./modulos/identidades/rutas.js";
import { rutasNoticias } from "./modulos/noticias/rutas.js";
import { rutasMovil } from "./modulos/movil/rutas.js";
import { rutasOperaciones } from "./modulos/operaciones/rutas.js";
import { rutasPortal } from "./modulos/portal/rutas.js";
import { rutasRegistros } from "./modulos/registros/rutas.js";
import { rutasSesion } from "./modulos/sesion/rutas.js";
import { rutasUsuarios } from "./modulos/usuarios/rutas.js";

export function crearApp() {
  const app = express();
  app.set("trust proxy", 1); // Railway entrega los pedidos a través de un proxy
  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"], // la interfaz usa atributos style
          imgSrc: ["'self'", "data:", "blob:"],
          connectSrc: ["'self'"],
          workerSrc: ["'self'", "blob:"],
          mediaSrc: ["'self'", "blob:"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: entorno.produccion ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use((_req, res, next) => {
    res.set("permissions-policy", "camera=(self), geolocation=(self), microphone=()");
    next();
  });
  app.use(
    compression({
      filter: (req, res) => !/event-stream/.test(String(res.getHeader("content-type"))) && compression.filter(req, res),
    })
  );

  const api = express.Router();
  api.get("/salud", async (_req, res) => {
    await consulta("SELECT 1");
    res.json({ ok: true });
  });
  api.use((_req, res, next) => {
    res.set("cache-control", "no-store");
    next();
  });
  api.use(soloDesdeLaApp, cargarUsuario);
  api.use("/archivos", rutasArchivos); // recibe binarios: va antes del lector de JSON
  api.use(express.json({ limit: "30mb" }));
  api.use("/sesion", rutasSesion);
  api.use("/noticias", rutasNoticias);
  api.use("/eventos", rutasEventos);
  api.use("/portal", rutasPortal);
  api.use(soloEquipo); // de aquí en adelante, sólo personal de la empresa
  api.use("/registros", rutasRegistros);
  api.use("/operaciones", rutasOperaciones);
  api.use("/dispositivos", rutasDispositivos);
  api.use("/movil", rutasMovil);
  api.use("/usuarios", rutasUsuarios);
  api.use("/identidades", rutasIdentidades);
  api.use("/bitacora", rutasBitacora);
  api.use("/asistente", rutasAsistente);
  api.use(() => {
    throw noExiste("Esa ruta no existe.");
  });
  app.use("/api", api);

  const web = path.join(RAIZ, "frontend/dist");
  if (fs.existsSync(web)) {
    app.use("/assets", express.static(path.join(web, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(web, { maxAge: 0 }));
    app.get(/^\/[\w-]*$/, (_req, res) => res.sendFile(path.join(web, "index.html")));
  }
  app.use(errores);
  return app;
}
