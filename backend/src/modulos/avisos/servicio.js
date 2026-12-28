/**
 * Avisos al teléfono (servicio de Expo, que en Android entrega por Firebase).
 * El texto se ve con la pantalla bloqueada: no lleva montos, nombres de clientes ni direcciones.
 */
import { consulta } from "../../bd/conexion.js";
import { entorno } from "../../config/entorno.js";

/** Técnicos de una obra: por su perfil o por estar en la cuadrilla. */
export const tecnicosDe = async (pid, c = { query: consulta }) =>
  (
    await c.query(
      `SELECT s.id FROM obra.staff s JOIN acceso.usuarios u ON u.id = s.id AND u.activo, obra.proyectos p
       WHERE p.id = $1 AND s.rol = 'TECNICO'
         AND ((s.datos -> 'proyectos')::jsonb ? p.id OR (s.persona_id IS NOT NULL AND (p.datos -> 'cuadrilla')::jsonb ? s.persona_id))`,
      [pid]
    )
  ).rows.map(r => r.id);

const RESPUESTA = {
  ALMACEN: "lo entrega el almacén.",
  OFICINA: "lo compra la oficina.",
  TECNICO: "puede comprarlo. Vea el monto autorizado.",
  RECHAZADO: "no fue aprobado. Vea el motivo.",
};

/** Qué avisar por un cambio: [{ para: [usuarios], titulo, cuerpo, ir }]. «previos»: técnicos de la obra antes del cambio. */
async function avisosDe({ col, antes, ahora, previos }) {
  const de = antes?.estado, a = ahora.estado, r = []; // prettier-ignore
  if (col === "gastos" && a !== de) {
    const dato = { para: [ahora.creadoPor], ir: "gastos/" + ahora.id };
    if (a === "PAGADO") r.push({ ...dato, titulo: de === "RECLAMO" ? "La oficina respondió" : "Pago efectuado", cuerpo: `${ahora.codigo}: revíselo y confirme que lo recibió.` }); // prettier-ignore
    if (a === "OBSERVADO") r.push({ ...dato, titulo: "Falta corregir un gasto", cuerpo: `${ahora.codigo}: la oficina dejó una indicación.` }); // prettier-ignore
  }
  if (col === "pedidos" && a !== de && RESPUESTA[a])
    r.push({ para: [ahora.creadoPor], titulo: "Respondieron su pedido", cuerpo: `${ahora.codigo}: ${RESPUESTA[a]}`, ir: "pedidos/" + ahora.id }); // prettier-ignore
  if (col === "compras" && ahora.paso === 5 && antes?.paso !== 5)
    r.push({ para: await tecnicosDe(ahora.proyectoId), titulo: "Materiales por recibir", cuerpo: `Orden ${ahora.codigo}: prepárese para contar y revisar.`, ir: "recibir/" + ahora.id }); // prettier-ignore
  if (col === "staff" && ahora.rol === "TECNICO" && (ahora.proyectos || []).some(p => !(antes?.proyectos || []).includes(p)))
    r.push({ para: [ahora.id], titulo: "Tiene una obra asignada", cuerpo: "Abra la app para verla.", ir: "" });
  if (col === "proyectos" && previos) {
    const nuevos = (await tecnicosDe(ahora.id)).filter(u => !previos.includes(u));
    r.push({ para: nuevos, titulo: "Tiene una obra asignada", cuerpo: `Obra ${ahora.codigo}.`, ir: "" });
  }
  return r;
}

async function porExpo(mensajes) {
  const r = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(entorno.claveExpo ? { authorization: "Bearer " + entorno.claveExpo } : {}),
    },
    body: JSON.stringify(mensajes),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error("Expo respondió " + r.status);
  return (await r.json()).data || [];
}
let enviar = porExpo;
/** Las pruebas miran los avisos sin mandarlos. */
export const fijarEnvio = fn => (enviar = fn);

async function mandar(lista, autor) {
  for (const { para, titulo, cuerpo, ir } of lista) {
    const ids = [...new Set(para)].filter(u => u && u !== autor);
    if (!ids.length) continue;
    const tk = (await consulta("SELECT token FROM acceso.dispositivos WHERE usuario_id = ANY($1)", [ids])).rows.map(r => r.token);
    for (let i = 0; i < tk.length; i += 100) {
      const t = tk.slice(i, i + 100);
      const rs = await enviar(t.map(to => ({ to, title: titulo, body: cuerpo, data: { ir }, channelId: "obra", priority: "high", sound: "default" }))); // prettier-ignore
      const baja = t.filter((_, k) => rs[k]?.details?.error === "DeviceNotRegistered");
      if (baja.length) await consulta("DELETE FROM acceso.dispositivos WHERE token = ANY($1)", [baja]);
    }
  }
}

/** Se llama con el cambio ya guardado. Un aviso que falla no afecta al registro: la información está en la app. */
export async function avisarCambio(cambio, autor) {
  try {
    await mandar(await avisosDe(cambio), autor);
  } catch (e) {
    console.warn("Avisos al teléfono:", e.message);
  }
}
