/**
 * Demostración · gastos y transportes.
 */
import { GASTOS, O } from "../enlaces.js";
import { G, L, S } from "../base/estado.js";
import { nid } from "../base/formato.js";
import { guardar } from "../base/sincronizacion.js";
import { d, papel, r2 } from "./laminas.js";

export async function gastos() {
  const P = n => L("proyectos").find(p => p.demo && p.codigo === "SC-DEMO-00" + n),
    bsd = n => "Bs " + n.toFixed(2),
    qr = async (n, tit, rol, pred) =>
      (
        await GASTOS.registrarQR(
          P(n).id,
          {
            qrf: [
              await papel("QR de cobro", [tit, "Demostración: no genera ningún pago"], `SOLARCONTROL360 DEMO SIN VALOR ${tit}`),
            ],
            qrt: tit,
            qrb: "Banco de demostración",
          },
          { rol, pred, demo: true }
        )
      ).id;
  const it = (cod, cant, precio, spec) => {
      const m = O.catalogo(1).find(x => x.cod === cod);
      return { cod, desc: m.desc, cant, u: m.u, precio: precio ?? null, spec: spec || m.spec || "" };
    },
    libre = (desc, cant, u, precio, spec) => ({ cod: "", desc, cant, u, precio, spec });
  const alta = async (n, tipo, x, resp) => {
    const p = P(n),
      id = nid("GAS"),
      g = {
        id,
        demo: true,
        proyectoId: p.id,
        tipo,
        codigo: GASTOS.codigo(p.id, id),
        observado: null,
        obs: "Registro de demostración",
        historial: [{ f: x.fecha + "T09:20:00", por: S.uid, t: "Registrado" }],
        ...x,
        total: x.total ?? r2(x.items.reduce((a, i) => a + i.cant * (i.precio || 0), 0)),
      };
    if (resp)
      await GASTOS.adjuntar(
        [
          await papel(resp, [
            `Obra ${p.codigo}`,
            `Proveedor: ${x.proveedor || "Almacén"}`,
            `Número: ${x.doc || (x.entrega || {}).doc || "-"}`,
            ...x.items.map(i => `${i.cant} ${i.u} ${i.desc}`.slice(0, 46)),
            "",
            g.total ? "TOTAL " + bsd(g.total) : "",
          ]),
        ],
        p.id,
        id,
        resp + " de demostración"
      );
    await guardar("gastos", g);
    if (tipo === "COMPRA")
      for (const i of x.items)
        if (i.cod)
          await guardar("movimientos", {
            id: nid("MOV"),
            demo: true,
            cod: i.cod,
            cant: i.cant,
            destino: x.destino === "OBRA" ? p.id : "",
            motivo: `${x.tipoDoc} ${x.doc}`,
            ref: id,
            fecha: x.fecha,
          });
    if (tipo === "USO" && x.origen === "ALMACEN")
      for (const i of x.items)
        for (const [c, de] of [
          [-i.cant, ""],
          [i.cant, p.id],
        ])
          await guardar("movimientos", {
            id: nid("MOV"),
            demo: true,
            cod: i.cod,
            cant: c,
            destino: de,
            motivo: "Entrega a " + g.codigo,
            ref: id,
            fecha: x.fecha,
          });
    return g;
  };
  const paga = async (gs, trans, conf) => {
    const pid = gs[0].proyectoId,
      k = nid("PAG"),
      t = r2(gs.reduce((a, g) => a + g.total, 0)),
      f = d(-1);
    await GASTOS.adjuntar(
      [await papel("Comprobante de pago", [`Operación ${trans}`, `Monto ${bsd(t)}`, `Fecha ${f}`])],
      pid,
      k,
      "Comprobante " + trans
    );
    for (const g of gs)
      await guardar("gastos", {
        ...G("gastos", g.id),
        estado: conf ? "CONFIRMADO" : "PAGADO",
        pago: {
          id: k,
          fecha: f,
          trans,
          metodo: "QR",
          monto: g.total,
          lote: t,
          n: gs.length,
          nota: "",
          por: S.uid,
          en: f + "T15:00:00.000Z",
        },
        ...(conf ? { confirmado: { por: S.uid, fecha: d(0) } } : {}),
        historial: [...g.historial, { f: f + "T15:00:00.000Z", por: S.uid, t: "Pagado", x: "QR " + trans }],
      });
  };
  const base = { quien: "REPOSICION", destino: "OBRA", tipoDoc: "Factura" },
    via = (n, o) => ({
      origenT: "Almacén de ejemplo, Parque Industrial, Santa Cruz de la Sierra",
      destinoT: `${P(n).direccion}, ${P(n).municipio}`,
      viaje: "Ida",
      extra: 0,
      momento: "ENTREGA",
      quien: "DIRECTO",
      ...o,
      total: o.flete + (o.extra || 0),
    });
  if (P(1)) {
    const a = await qr(1, "Juan Demo", "Instalador", true),
      t = await qr(1, "Transportes Demo", "Transportista");
    const g1 = await alta(
      1,
      "TRANSPORTE",
      via(1, {
        items: [it("EQ-01", 10, null, "550 Wp, en pallet y de canto")],
        proveedor: "Transportes Demo",
        vehiculo: "Camión de 3 t",
        placa: "DEMO-001",
        hora: "08:00",
        km: 14,
        flete: 220,
        extra: 30,
        fecha: d(-5),
        qrId: t,
        estado: "ENVIADO",
        entrega: {
          fecha: d(-5),
          hora: "09:10",
          doc: "TD-101",
          recibio: "Marcelo Demo",
          estado: "Completa y sin daños",
          detalle: "",
          motivo: "",
        },
      }),
      "Recibo de transporte"
    );
    await paga([g1], "DEMO-5001", 1);
    const g2 = await alta(
      1,
      "COMPRA",
      {
        ...base,
        items: [it("CA-01", 6, 14), libre("Broca para metal 8 mm", 2, "pza", 18, "HSS, 8 mm")],
        proveedor: "Ferretería Demo",
        doc: "F-2201",
        fecha: d(-2),
        qrId: a,
        estado: "ENVIADO",
      },
      "Factura"
    );
    await paga([g2], "DEMO-5002");
    await alta(
      1,
      "COMPRA",
      {
        ...base,
        items: [
          libre("Cinta aislante 20 m", 4, "rollo", 12, "PVC, 600 V, 19 mm"),
          libre("Amarras negras 200 mm", 1, "bolsa", 35, "Resistentes a rayos UV, 100 unidades"),
        ],
        proveedor: "Electro Demo",
        doc: "F-880",
        fecha: d(0),
        qrId: a,
        estado: "ENVIADO",
      },
      "Factura"
    );
    await alta(
      1,
      "TRANSPORTE",
      via(1, {
        items: [it("EQ-02", 1, null, "5 kW, en su caja original")],
        proveedor: "Transportes Demo",
        vehiculo: "Camioneta",
        placa: "DEMO-002",
        hora: "14:00",
        km: 14,
        flete: 90,
        fecha: d(1),
        qrId: t,
        estado: "ORDEN",
      })
    );
    await alta(
      1,
      "USO",
      {
        items: [it("CO-01", 2)],
        origen: "ALMACEN",
        etapa: 9,
        doc: "NE-15",
        entrego: "Pedro Demo",
        fecha: d(-1),
        estado: "REGISTRADO",
      },
      "Nota de entrega"
    );
  }
  if (P(3)) {
    const a = await qr(3, "Luis Demo", "Instalador", true);
    await alta(
      3,
      "COMPRA",
      {
        ...base,
        items: [libre("Disco de corte 4 1/2", 3, "pza", 15, "Para metal, 1 mm")],
        proveedor: "Ferretería Demo",
        doc: "F-2230",
        fecha: d(-1),
        qrId: a,
        estado: "OBSERVADO",
        observado: { por: S.uid, fecha: d(0), motivo: "No se lee el monto en la factura. Por favor, envíe otra foto." },
      },
      "Factura borrosa"
    );
  }
  if (P(4)) {
    const a = await qr(4, "Carla Demo", "Instalador", true);
    for (const [k, n, u, p, s, doc, r] of [
      ["Sellador de poliuretano", 2, "tubo", 48, "310 ml, gris, exterior", "F-3310", "Factura"],
      ["Terminales de compresión 6 mm²", 20, "pza", 2.5, "Cobre estañado", "R-77", "Recibo"],
    ])
      await alta(
        4,
        "COMPRA",
        {
          ...base,
          tipoDoc: r,
          items: [libre(k, n, u, p, s)],
          proveedor: "Electro Demo",
          doc,
          fecha: d(0),
          qrId: a,
          estado: "ENVIADO",
        },
        r
      );
    await alta(
      4,
      "TRANSPORTE",
      via(4, {
        items: [libre("Herramientas y escaleras", 1, "viaje", null, "Retiro de obra")],
        proveedor: "Carla Demo",
        vehiculo: "Camioneta propia",
        hora: "07:30",
        km: 118,
        viaje: "Ida y vuelta",
        flete: 180,
        extra: 20,
        quien: "REPOSICION",
        fecha: d(0),
        qrId: a,
        estado: "ENVIADO",
        entrega: {
          fecha: d(0),
          hora: "11:20",
          doc: "P-04",
          recibio: "Pedro Demo",
          estado: "Completa y sin daños",
          detalle: "",
          motivo: "",
        },
      }),
      "Recibo de peajes"
    );
  }
}
