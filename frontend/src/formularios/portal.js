/**
 * Formularios · portal del cliente.
 */
import { B } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, L, S } from "../base/estado.js";
import { abrir } from "../base/formularios.js";
import { aviso } from "../base/interfaz.js";
import { A, F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { cfg } from "../servicios/configuracion.js";
import { ctx } from "../servicios/expediente.js";

F.portal = pid => {
  const p = G("proyectos", pid);
  return {
    titulo: "Acceso del cliente",
    intro:
      "Vincula el proyecto con la cuenta del cliente. Su portal muestra el avance y sólo las fotos marcadas para él. Las cuentas de clientes las crea el administrador en Configuración.",
    valores: { uid: p.clienteUid },
    boton: "Vincular y publicar",
    campos: [
      {
        k: "uid",
        l: "Cuenta del cliente",
        t: "sel",
        req: 1,
        ancho: 1,
        op: S.clientes.map(c => [c.id, `${c.nombre} · ${c.correo}`]),
      },
    ],
    async guardar(v) {
      await guardar("proyectos", { ...p, clienteUid: v.uid });
      await publicar(pid);
    },
  };
};

export async function publicar(pid) {
  const uid = G("proyectos", pid).clienteUid;
  if (!uid) return abrir("portal", [pid]);
  const out = {
    en: new Date().toISOString(),
    empresa: cfg().empresa,
    telefono: cfg().telefono,
    proyectos: L("proyectos")
      .filter(p => p.clienteUid === uid)
      .map(p => {
        const x = ctx(p.id);
        return {
          id: p.id,
          codigo: p.codigo,
          cliente: p.cliente,
          direccion: p.direccion,
          kwp: p.kwp || null,
          tipo: p.tipo,
          inicio: p.inicio || "",
          fin: p.fin || "",
          supervisor: p.supervisor || "",
          estado: T.ESTADOS[x.estado - 1],
          avance: x.avance,
          hitos: T.HITOS.filter(h => N.aplica(h, p)).map(h => {
            const d = x.hitos.get(h.n) || {};
            return { n: h.n, nombre: h.nombre, corto: h.corto, estado: d.estado || "PENDIENTE", fin: d.fin || "" };
          }),
          fotos: x.fotos
            .filter(f => f.cliente && !f.anulada && f.assetId)
            .map(f => ({ a: f.assetId, t: f.thumbId || f.assetId, desc: f.desc, fecha: f.fecha })),
          obs: x.obs.map(o => ({ texto: o.texto, estado: o.estado, solucion: o.solucion || "" })),
        };
      }),
  };
  await B.encolar("portal/" + uid, out);
  B.vaciar();
  aviso("Portal del cliente actualizado");
}

A.publicar = publicar;
