/**
 * Formularios · compras y recepción.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { aplicarRecepcion, porRecibir } from "@sc360/compartido/recepcion.js";
import { subirFotos } from "../base/archivos.js";
import { De, G, L, S } from "../base/estado.js";
import { esc, nid, num } from "../base/formato.js";
import { aviso } from "../base/interfaz.js";
import { exige } from "../base/permisos.js";
import { F } from "../base/registro.js";
import { guardar, guardarRecepcion } from "../base/sincronizacion.js";
import { categorias } from "../servicios/configuracion.js";
import { comp, porPedir } from "../servicios/expediente.js";
import { hora, hoy } from "../servicios/fechas.js";
import { nomGente } from "../servicios/personal.js";

F.solicitud = pid => {
  if (!comp(pid).aprobado) {
    aviso("Las compras salen del cómputo aprobado.", 1);
    return;
  }
  const f = porPedir(pid);
  if (!f.length) {
    aviso("No hay materiales pendientes de pedir.");
    return;
  }
  const n = {};
  f.forEach(l => (n[l.cat] = (n[l.cat] || 0) + 1));
  return {
    titulo: "Solicitud de compra",
    boton: "Generar",
    intro: `${f.length} materiales con faltante. La cantidad descuenta el almacén y lo ya pedido.`,
    valores: { cats: Object.keys(n).filter(k => !["HE", "SE"].includes(k)) },
    campos: [
      {
        k: "cats",
        l: "Categorías a incluir",
        t: "multi",
        op: categorias()
          .filter(c => n[c[0]])
          .map(c => [c[0], `${c[1]} (${n[c[0]]})`]),
      },
      { k: "necesaria", l: "Fecha en que se necesita", t: "date" },
      { k: "nota", l: "Nota", t: "area" },
    ],
    async guardar(v) {
      const it = f
        .filter(l => v.cats.includes(l.cat))
        .map(l => ({
          cod: l.cod,
          desc: l.desc,
          u: l.u,
          spec: l.spec,
          marca: l.marca,
          modelo: l.modelo,
          cant: l.pedir,
          precio: l.precio,
          ok: 0,
          mal: 0,
        }));
      if (!it.length) return "Elegir al menos una categoría.";
      const k = De("compras", pid).length + 1;
      await guardar("compras", {
        id: nid("CMP"),
        codigo: `${G("proyectos", pid).codigo}/C${k}`,
        proyectoId: pid,
        items: it,
        paso: 1,
        nota: v.nota,
        necesaria: v.necesaria,
        historial: [{ paso: 1, por: S.uid, fecha: hoy() }],
        recepciones: [],
      });
    },
  };
};

F.compra = id => {
  const c = G("compras", id),
    s = c.paso + 1,
    per = { 2: "compra_tec", 3: "compra_adm", 4: "compra_adm", 5: "compra_adm" }[s];
  if (!per || !exige(per)) return;
  const campos =
    s === 4
      ? [1, 2, 3].flatMap(i => [
          { k: "p" + i, l: `Proveedor ${i}`, req: i === 1 },
          { k: "m" + i, l: "Monto cotizado", u: "Bs", t: "num", req: i === 1 },
          { k: "z" + i, l: "Plazo de entrega", u: "días", t: "num" },
        ])
      : s === 5
        ? [
            { k: "proveedor", l: "Proveedor elegido", req: 1, t: "sel", op: (c.cotizaciones || []).map(q => q.p) },
            { k: "oc", l: "Número de orden de compra", req: 1 },
            { k: "entrega", l: "Entrega comprometida", t: "date" },
            { k: "nota", l: "Motivo de la elección", t: "area", req: (c.cotizaciones || []).length > 1 },
          ]
        : [{ k: "nota", l: "Nota", t: "area" }];
  return {
    titulo: `${c.codigo} · ${T.PASOS_COMPRA[s - 1]}`,
    boton: s <= 3 ? "Aprobar" : "Registrar",
    campos,
    quitar: [
      "Rechazar solicitud",
      async () => {
        await guardar("compras", { ...c, rechazada: { por: S.uid, fecha: hoy() } });
      },
    ],
    async guardar(v) {
      const u = { ...c, paso: s, historial: [...c.historial, { paso: s, por: S.uid, fecha: hoy(), nota: v.nota || "" }] };
      if (s === 4) u.cotizaciones = [1, 2, 3].filter(i => v["p" + i]).map(i => ({ p: v["p" + i], m: v["m" + i], z: v["z" + i] }));
      if (s === 5) {
        u.proveedor = v.proveedor;
        u.oc = v.oc;
        u.entrega = v.entrega;
      }
      await guardar("compras", u);
    },
  };
};

/** El proveedor no entregará lo que falta: se cierra el saldo, o se anula la orden si no llegó nada. */
F.cerrarsaldo = id => {
  if (!exige("compra_adm")) return;
  const c = G("compras", id),
    llego = c.items.some(x => x.ok > 0),
    falta = c.items.filter(x => (x.ok || 0) < x.cant);
  return {
    titulo: `${llego ? "Cerrar saldo" : "Anular orden"} · ${c.codigo}`,
    boton: llego ? "Cerrar saldo" : "Anular orden",
    intro: `<p>${llego ? "La orden queda por lo recibido." : "No se recibió nada de esta orden."} Lo que falta vuelve a quedar disponible para pedirse:</p><ul>${falta.map(x => `<li>${esc(x.desc)}: ${num(N.r2(x.cant - (x.ok || 0)))} ${esc(x.u)}</li>`).join("")}</ul>`,
    campos: [{ k: "motivo", l: "Motivo", t: "area", req: 1 }],
    async guardar(v) {
      const por = { por: S.uid, fecha: hoy(), motivo: v.motivo };
      if (!llego) return void (await guardar("compras", { ...c, rechazada: por }, v.motivo));
      await guardar(
        "compras",
        {
          ...c,
          paso: 7,
          items: c.items.map(x => ({ ...x, cant: x.ok || 0 })),
          saldo: { ...por, items: falta.map(x => ({ cod: x.cod, desc: x.desc, u: x.u, cant: N.r2(x.cant - (x.ok || 0)) })) },
          historial: [...c.historial, { paso: 7, por: S.uid, fecha: hoy(), nota: "Saldo cerrado: " + v.motivo }],
        },
        v.motivo
      );
    },
  };
};

F.recepcion = id => {
  const c = G("compras", id);
  if (c.paso < 5) {
    aviso("Falta la orden de compra.", 1);
    return;
  }
  const it = porRecibir(c);
  return {
    titulo: `Recepción · ${c.codigo}`,
    valores: {
      proveedor: c.proveedor,
      resultado: "Aceptación total",
      fecha: hoy(),
      hora: hora(),
      ...Object.fromEntries(it.map(x => ["r" + x.i, x.pend])),
    },
    campos: [
      { k: "proveedor", l: "Proveedor", req: 1 },
      { k: "factura", l: "Factura o documento", req: 1 },
      { k: "fecha", l: "Fecha", t: "date", req: 1 },
      { k: "hora", l: "Hora", t: "time", req: 1 },
      { k: "responsable", l: "Recibió", req: 1, lista: nomGente() },
      { k: "resultado", l: "Resultado", t: "sel", op: ["Aceptación total", "Aceptación parcial", "Rechazo"], req: 1 },
      ...it.flatMap(x => [
        { t: "titulo", l: `${x.desc} · se esperan ${num(x.pend)} ${x.u}` },
        { k: "r" + x.i, l: "Recibido en buen estado", u: x.u, t: "num" },
        { k: "d" + x.i, l: "Dañado", u: x.u, t: "num" },
        ...(x.cod.startsWith("EQ")
          ? [
              { k: "b" + x.i, l: "Marca", def: x.marca },
              { k: "o" + x.i, l: "Modelo", def: x.modelo },
              { k: "s" + x.i, l: "Números de serie", t: "area", ayuda: "Uno por línea; se crean en el registro de equipos" },
            ]
          : []),
      ]),
      { k: "obs", l: "Diferencias y observaciones", t: "area" },
      { k: "fotos", l: "Fotografías de lo recibido", t: "fotos", req: 1 },
    ],
    async guardar(v) {
      const r = {
          id: nid("REC"),
          proveedor: v.proveedor,
          factura: v.factura,
          fecha: v.fecha,
          hora: v.hora,
          responsable: v.responsable,
          resultado: v.resultado,
          obs: v.obs,
          items: it.map(x => ({
            i: x.i,
            ok: v["r" + x.i] || 0,
            mal: v["d" + x.i] || 0,
            marca: v["b" + x.i],
            modelo: v["o" + x.i],
            series: (v["s" + x.i] || "").split(/\n+/),
          })),
        },
        dup = r.items.flatMap(x => x.series.map(s => s.trim())).find(s => s && L("equipos").some(e => e.serie === s));
      if (dup) return `La serie ${dup} ya está registrada.`;
      let n;
      try {
        n = aplicarRecepcion(G("compras", id), r, { usuario: S.uid, dia: hoy() });
      } catch (e) {
        return e.message;
      }
      await subirFotos(v.fotos, { proyectoId: c.proyectoId, cat: "MATERIALES", ref: r.id, desc: `Recepción ${v.factura}` });
      await guardarRecepcion(id, r, n);
    },
  };
};
