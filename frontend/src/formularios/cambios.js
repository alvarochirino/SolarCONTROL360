/**
 * Formularios · órdenes de cambio.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { subirFotos } from "../base/archivos.js";
import { De, G, S } from "../base/estado.js";
import { esc, nid } from "../base/formato.js";
import { exige } from "../base/permisos.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { catalogo } from "../servicios/almacen.js";
import { SN, hoy } from "../servicios/fechas.js";
import { nomGente } from "../servicios/personal.js";

/* ---------- imprevistos y órdenes de cambio ---------- */
F.cambio = (pid, desc) => ({
  titulo: "Registrar imprevisto",
  valores: { desc: desc || "" },
  campos: [
    { k: "tipo", l: "Situación", t: "sel", op: [...T.IMPREVISTOS, "Otra"], req: 1 },
    { k: "responsable", l: "Responsable", req: 1, lista: nomGente() },
    { k: "desc", l: "Descripción", t: "area", req: 1 },
    { k: "justifica", l: "Justificación", t: "area", req: 1 },
    { k: "solucion", l: "Solución propuesta", t: "area", req: 1 },
    { k: "afecta", l: "¿Afecta el diseño aprobado?", t: "sel", op: SN, req: 1 },
    { k: "reg", l: "¿Requiere aprobación de la distribuidora?", t: "sel", op: SN, req: 1 },
    { k: "fotos", l: "Fotografías", t: "fotos" },
  ],
  async guardar(v) {
    const id = nid("OC"),
      n = De("cambios", pid).length + 1;
    await subirFotos(v.fotos, { proyectoId: pid, cat: "INCIDENTES", ref: id, desc: "Imprevisto: " + v.tipo });
    delete v.fotos;
    await guardar("cambios", {
      ...v,
      id,
      proyectoId: pid,
      codigo: `${G("proyectos", pid).codigo}/OC${n}`,
      paso: 1,
      items: [],
      historial: [{ paso: 1, por: S.uid, fecha: hoy() }],
    });
  },
});

F.pasocambio = id => {
  const c = G("cambios", id),
    s = c.paso + 1,
    per = { 2: "cambio_tec", 3: "cambio_tec", 4: "cambio_adm", 5: "cambio_tec", 6: "cambio_tec", 7: "cambio", 8: "cambio" }[s];
  if (s > 8 || c.rechazado || !exige(per)) return;
  const mats = catalogo().map(m => [m.cod, `${m.cod} ${m.desc}`]);
  const campos = {
    2: [
      { k: "impTec", l: "Impacto técnico", t: "area", req: 1 },
      { k: "impCron", l: "Impacto en cronograma", u: "días", t: "num", req: 1 },
    ],
    3: [
      { t: "nota", l: "Materiales adicionales. Dejar vacío si no hay." },
      ...[0, 1, 2, 3, 4, 5].flatMap(i => [
        { k: "c" + i, l: `Material ${i + 1}`, t: "sel", op: mats },
        { k: "q" + i, l: "Cantidad adicional", t: "num" },
      ]),
    ],
    4: [
      {
        k: "impEco",
        l: "Impacto económico",
        u: "Bs",
        t: "num",
        req: 1,
        def: N.r2(
          (c.items || []).reduce(
            (a, i) =>
              a +
                i.cant *
                  (
                    ((G("computos", c.proyectoId) || {}).congelado || []).find(l => l.cod === i.cod) ||
                    catalogo().find(m => m.cod === i.cod) ||
                    {}
                  ).precio || 0,
            0
          )
        ),
      },
      { k: "paga", l: "Quién asume el costo", t: "sel", op: ["Cliente", "ARQPLAN Solar", "Proveedor", "Compartido"], req: 1 },
    ],
    5: [{ k: "revision", l: "Resultado de la revisión del diseño", t: "area", req: 1 }],
    6: [
      { k: "nombre", l: "Profesional que aprueba", req: 1 },
      { k: "registro", l: "Registro profesional", req: 1 },
      ...(c.reg === "Sí" ? [{ k: "refReg", l: "Referencia de aprobación de la distribuidora", req: 1 }] : []),
    ],
    7: [
      { k: "ejecucion", l: "Trabajo ejecutado", t: "area", req: 1 },
      { k: "fotos", l: "Fotografías", t: "fotos", req: 1 },
    ],
    8: [{ k: "cierre", l: "Documentos actualizados (planos, memoria, trámite)", t: "area", req: 1 }],
  }[s];
  return {
    titulo: `${c.codigo} · ${T.PASOS_CAMBIO[s - 1]}`,
    boton: s === 6 ? "Aprobar cambio" : "Registrar paso",
    intro: `<p>${esc(c.desc)}</p>`,
    campos,
    quitar:
      s <= 6
        ? [
            "Rechazar cambio",
            async () => {
              await guardar("cambios", { ...c, rechazado: { por: S.uid, fecha: hoy() } });
            },
          ]
        : null,
    async guardar(v) {
      const u = { ...c, paso: s, historial: [...c.historial, { paso: s, por: S.uid, fecha: hoy() }] };
      if (s === 3) {
        const m = {};
        for (let i = 0; i < 6; i++)
          if (v["c" + i]) {
            if (!(v["q" + i] > 0)) return "Cada material necesita una cantidad mayor que cero.";
            m[v["c" + i]] = (m[v["c" + i]] || 0) + v["q" + i];
          }
        u.items = Object.entries(m).map(([cod, cant]) => ({ cod, cant, desc: catalogo().find(x => x.cod === cod).desc }));
        const cg = (G("computos", c.proyectoId) || {}).congelado;
        if (cg) {
          const f = u.items.filter(i => !cg.some(l => l.cod === i.cod));
          if (f.length)
            return "No están en el cómputo aprobado: " + f.map(i => i.cod).join(", ") + ". Crear una versión nueva del cómputo.";
        }
      } else if (s === 6) {
        u.aprobTec = { nombre: v.nombre, registro: v.registro, por: S.uid, fecha: hoy() };
        if (v.refReg) u.aprobReg = { ref: v.refReg, fecha: hoy() };
      } else {
        if (v.fotos) {
          await subirFotos(v.fotos, { proyectoId: c.proyectoId, cat: "INCIDENTES", ref: id, desc: "Ejecución " + c.codigo });
          delete v.fotos;
        }
        Object.assign(u, v);
      }
      await guardar("cambios", u);
    },
  };
};
