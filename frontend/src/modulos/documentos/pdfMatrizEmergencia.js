/**
 * PDF de la matriz de materiales y de la ficha de emergencia.
 */
import { O } from "../../enlaces.js";
import { G } from "../../base/estado.js";
import { num } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { A } from "../../base/registro.js";
import { bajar } from "./librerias.js";
import { docPdf } from "./pdf.js";

A.pdfmatriz = async pid => {
  aviso("Generando PDF…");
  const p = G("proyectos", pid),
    ls = O.lineas(pid),
    pr = O.presup(pid, ls),
    c = O.comp(pid),
    sec = O.categorias()
      .map(([k, n]) => ({
        t: n,
        head: [
          "Código",
          "Descripción",
          "Unidad",
          "Proyecto",
          "Verificado",
          "Requerido",
          "Disponible",
          "Faltante",
          "P. unitario",
          "Total Bs",
        ],
        body: ls
          .filter(l => l.cat === k && l.req > 0)
          .map(l => [
            l.cod,
            l.desc,
            l.u,
            num(l.qP),
            num(l.qI),
            num(l.req),
            num(l.disp),
            num(l.falta),
            l.precio === null ? "sin precio" : num(l.precio),
            num(l.sub),
          ]),
      }))
      .filter(s => s.body.length);
  sec.push({
    t: "Presupuesto general",
    kv: [
      ...Object.values(pr.porCat)
        .filter(q => q.items)
        .map(q => [q.nombre, "Bs " + num(q.sub)]),
      ["Subtotal", "Bs " + num(pr.sub)],
      ["Impuestos", "Bs " + num(pr.imp)],
      ["Contingencia", "Bs " + num(pr.cont)],
      ["Presupuesto final", "Bs " + num(pr.final)],
      ...(pr.sinPrecio ? [["Atención", `${pr.sinPrecio} ítems sin precio`]] : []),
    ],
  });
  await bajar(
    `${p.codigo} Presupuesto v${c.version || 1}.pdf`,
    await docPdf("Cómputo y presupuesto de materiales", p, sec, {
      hor: 1,
      num: `Versión ${c.version || 1} ${c.aprobado ? "aprobada" : "borrador"} · Responsable: ${p.responsable || "-"}`,
    })
  );
};

A.pdfemergencia = async pid => {
  const p = G("proyectos", pid),
    z = O.cfg().zonas.find(q => q.nombre === p.zona) || {};
  await bajar(
    `${p.codigo} Ficha de emergencia.pdf`,
    await docPdf("Ficha rápida de emergencia", p, [
      {
        kv: [
          ["Dirección", p.direccion],
          ["Coordenadas", p.lat ? `${p.lat}, ${p.lon}` : "Sin registrar"],
          ["Cliente", `${p.cliente} · ${p.telefono || "-"}`],
          ["Supervisor", p.supervisor || "-"],
          [
            "Instalación",
            `${p.tipo}, ${p.kwp || "-"} kWp${+p.bateria_kwh ? `, baterías ${p.bateria_kwh} kWh` : ", sin baterías"}`,
          ],
          ["Emergencias", z.emergencias || "SIN CONFIGURAR"],
          ["Bomberos", z.bomberos || "SIN CONFIGURAR"],
          ["Centro médico", z.hospital || "SIN CONFIGURAR"],
          ["Oficina central", z.oficina || "SIN CONFIGURAR"],
        ],
      },
      {
        t: "Aviso eléctrico",
        txt: "Los paneles fotovoltaicos generan tensión mientras reciben luz, aunque el resto del sistema esté desconectado. Tratar los cables DC como energizados.",
      },
    ])
  );
};
