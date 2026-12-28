import { Router } from "express";
import * as s from "./servicio.js";

export const rutasRegistros = Router();
rutasRegistros.get("/:col", async (req, res) => res.json({ registros: await s.listar(req.params.col, req.usuario) }));
rutasRegistros.get("/:col/:id", async (req, res) => res.json(await s.leer(req.params.col, req.params.id, req.usuario)));
rutasRegistros.put("/:col/:id", async (req, res) =>
  res.json(await s.guardar(req.params.col, req.params.id, req.body.datos, req.usuario, req.body.motivo))
);
rutasRegistros.delete("/:col/:id", async (req, res) => {
  await s.borrar(req.params.col, req.params.id, req.usuario);
  res.json({ ok: true });
});
