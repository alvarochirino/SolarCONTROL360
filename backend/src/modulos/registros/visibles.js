/**
 * Lo que un técnico recibe de los gastos ajenos: sólo material y cantidad, que hacen falta para las existencias.
 * Ni montos, ni a quién se pagó, ni los respaldos.
 */
import { consulta } from "../../bd/conexion.js";

const ajeno = g => ({
  id: g.id,
  proyectoId: g.proyectoId,
  tipo: g.tipo,
  estado: g.estado,
  codigo: g.codigo,
  creadoPor: g.creadoPor,
  creadoEn: g.creadoEn,
  items: (g.items || []).map(({ cod, desc, cant, u }) => ({ cod, desc, cant, u })),
  ajeno: true,
});

/** Referencias de respaldos (gasto o pago) que no son de esta persona. */
async function refsAjenas(usuario) {
  const r = await consulta("SELECT id, creado_por, datos #>> '{pago,id}' AS pago FROM obra.gastos");
  const mias = new Set(r.rows.filter(g => g.creado_por === usuario.id).flatMap(g => [g.id, g.pago]));
  return new Set(r.rows.flatMap(g => [g.id, g.pago]).filter(x => x && !mias.has(x)));
}

export async function recortar(col, l, usuario) {
  if (usuario.rol !== "TECNICO") return l;
  if (col === "gastos") return l.map(g => (g.creadoPor === usuario.id ? g : ajeno(g)));
  if (["fotos", "documentos"].includes(col) && l.some(f => f.ref)) {
    const no = await refsAjenas(usuario);
    return l.filter(f => !no.has(f.ref));
  }
  return l;
}
