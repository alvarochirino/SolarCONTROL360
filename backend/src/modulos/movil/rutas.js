/** Todo lo que la app móvil necesita para trabajar sin señal, en un solo pedido y sin precios de proveedores. */
import { Router } from "express";
import { DATOS } from "@sc360/compartido/datos.js";
import { listar } from "../registros/servicio.js";

export const rutasMovil = Router();
const COLS = ["proyectos", "compras", "equipos", "gastos", "qrs", "pedidos", "fotos", "documentos", "personal", "staff", "catalogo", "config"]; // prettier-ignore
const elegir = (o, ks) => Object.fromEntries(ks.filter(k => o[k] !== undefined).map(k => [k, o[k]]));

rutasMovil.get("/datos", async (req, res) => {
  const u = req.usuario, d = {}; // prettier-ignore
  await Promise.all(COLS.map(async c => (d[c] = await listar(c, u))));
  const g = d.config.find(x => x.id === "general") || {}, yo = d.staff.find(x => x.id === u.id) || {}, ficha = d.personal.find(p => p.id === yo.persona) || {}; // prettier-ignore
  const item = ({ cod, desc, u: un, cant, ok, mal, marca, modelo }) => ({ cod, desc, u: un, cant, ok, mal, marca, modelo });
  const base = new Map(DATOS.MATERIALES.map(([cod, cat, desc, un, , , spec]) => [cod, { cod, cat, desc, u: un, spec }]));
  for (const m of d.catalogo)
    base.set(m.id, { ...base.get(m.id), ...elegir(m, ["cat", "desc", "u", "spec", "inactivo"]), cod: m.id });
  res.json({
    usuario: { ...elegir(u, ["id", "nombre", "rol"]), persona: ficha.nombre || "" },
    habilitaciones: ficha.id ? elegir(ficha, ["capAltura", "venceAltura", "capElec", "venceElec"]) : null,
    beneficios: (g.beneficios || {})[u.rol] || [],
    general: { ...elegir(g, ["empresa", "telefono", "direccion"]), compraDirecta: Number(g.compraDirecta) || 0 },
    proyectos: d.proyectos.filter(p => !p.archivado).map(p => elegir(p, ["id", "codigo", "cliente", "direccion", "municipio", "lat", "lon", "supervisor", "cerrado", "panel", "inversor"])), // prettier-ignore
    compras: d.compras.filter(c => !c.rechazada && c.paso >= 5).map(c => ({
        ...elegir(c, ["id", "proyectoId", "codigo", "paso", "proveedor", "oc", "entrega", "creadoEn"]),
        items: c.items.map(item),
        recepciones: (c.recepciones || []).map(r => ({ ...elegir(r, ["id", "factura", "fecha", "hora", "responsable", "resultado", "obs"]), items: (r.items || []).map(item) })),
      })), // prettier-ignore
    equipos: d.equipos.map(e => elegir(e, ["id", "proyectoId", "tipo", "marca", "modelo", "serie", "estado", "fechaRec"])),
    gastos: d.gastos.filter(x => !x.ajeno && x.tipo !== "USO" && (u.rol !== "TECNICO" || x.creadoPor === u.id)),
    qrs: d.qrs.filter(q => !q.baja && !q.usado),
    pedidos: d.pedidos,
    fotos: d.fotos.filter(f => f.assetId && f.ref && !f.anulada).map(f => elegir(f, ["id", "proyectoId", "ref", "desc", "assetId", "thumbId"])), // prettier-ignore
    documentos: d.documentos.filter(f => f.assetId && f.ref).map(f => elegir(f, ["id", "proyectoId", "ref", "desc", "nombre", "assetId"])), // prettier-ignore
    personal: d.personal.filter(p => p.activo !== "No").map(p => p.nombre),
    materiales: [...base.values()].filter(m => !m.inactivo && m.cat !== "MO").map(m => elegir(m, ["cod", "cat", "desc", "u", "spec"])), // prettier-ignore
    al: new Date().toISOString(),
  });
});
