/**
 * Generador de PDF y contenido de cada acta.
 */
import { B, O } from "../../enlaces.js";
import { api } from "../../api/index.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De, G } from "../../base/estado.js";
import { f10, num } from "../../base/formato.js";
import { lib } from "./librerias.js";

/* ---------- PDF ---------- */
const lim = t =>
  String(t ?? "")
    .replace(/Ω/g, "ohm")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/→/g, ">")
    .replace(/[^\x00-\xff\n]/g, "");

export async function docPdf(tit, p, sec, op = {}) {
  const jsPDF = await lib("jspdf");
  const d = new jsPDF({ format: "letter", unit: "mm", orientation: op.hor ? "landscape" : "portrait" }),
    w = d.internal.pageSize.getWidth(),
    h = d.internal.pageSize.getHeight(),
    m = 16;
  let y = 38;
  const g = O.cfg();
  d.setFillColor(18, 48, 79);
  d.rect(0, 0, w, 26, "F");
  d.setFillColor(46, 139, 87);
  d.rect(0, 26, w, 1.6, "F");
  d.setTextColor(255);
  d.setFont("helvetica", "bold");
  d.setFontSize(16);
  d.text(lim(tit), m, 12);
  d.setFont("helvetica", "normal");
  d.setFontSize(9.5);
  d.text(lim(`${g.empresa} · ${p ? p.codigo + " · " : ""}${op.num || ""}`), m, 19.5);
  d.text("SOLARCONTROL 360", w - m, 19.5, { align: "right" });
  d.setTextColor(25);
  const esp = n => {
      if (y + n > h - 18) {
        d.addPage();
        y = 18;
      }
    },
    tit2 = t => {
      esp(18);
      d.setFont("helvetica", "bold");
      d.setFontSize(12);
      d.setTextColor(18, 48, 79);
      d.text(lim(t), m, y);
      d.setTextColor(25);
      y += 3;
    };
  if (p && p.demo) {
    d.setFont("helvetica", "bold");
    d.setFontSize(10);
    d.text("DOCUMENTO DE DEMOSTRACIÓN: datos ficticios, sin validez", m, y);
    y += 8;
  }
  const est = {
    rowPageBreak: "avoid",
    margin: { left: m, right: m, bottom: 18, top: 18 },
    styles: { fontSize: op.hor ? 8 : 9, cellPadding: 1.6, textColor: 25, lineColor: [205, 213, 220], lineWidth: 0.1 },
    headStyles: { fillColor: [18, 48, 79], textColor: 255 },
    alternateRowStyles: { fillColor: [246, 248, 249] },
  };
  for (const s of sec) {
    if (s.t) tit2(s.t);
    if (s.kv) {
      d.autoTable({
        ...est,
        startY: y,
        body: s.kv.map(r => r.map(lim)),
        theme: "plain",
        columnStyles: { 0: { fontStyle: "bold", cellWidth: 58 } },
      });
      y = d.lastAutoTable.finalY + 8;
    }
    if (s.head) {
      d.autoTable({
        ...est,
        startY: y,
        head: [s.head.map(lim)],
        body: (s.body.length ? s.body : [["Sin registros"]]).map(r => r.map(lim)),
        columnStyles: s.cs || {},
      });
      y = d.lastAutoTable.finalY + 8;
    }
    if (s.txt) {
      d.setFont("helvetica", "normal");
      d.setFontSize(10);
      for (const l of d.splitTextToSize(lim(s.txt), w - 2 * m)) {
        esp(6);
        d.text(l, m, y + 3);
        y += 5;
      }
      y += 6;
    }
    if (s.fotos && s.fotos.length) {
      const a = (w - 2 * m - 8) / 3;
      let k = 0;
      for (const f of s.fotos) {
        let im;
        try {
          im = await aJpg(f);
        } catch {
          continue;
        }
        if (k % 3 === 0) {
          if (k) y += a * 0.75 + 9;
          esp(a * 0.75 + 10);
        }
        const X = m + (k % 3) * (a + 4),
          r = im.h / im.w,
          H = Math.min(a * 0.75, a * r),
          W2 = H / r;
        d.addImage(im.u, "JPEG", X, y + 2, W2, H);
        d.setFont("helvetica", "normal");
        d.setFontSize(7.5);
        d.text(lim(`${f.desc} · ${f10(f.fecha)}`).slice(0, 48), X, y + a * 0.75 + 5.5);
        k++;
      }
      if (k) y += a * 0.75 + 13;
    }
  }
  if (op.firmas) {
    esp(48);
    tit2("Firmas");
    y += 2;
    const fs = op.firmas,
      a = (w - 2 * m - 8) / fs.length;
    fs.forEach((f, i) => {
      const X = m + i * (a + 4);
      if (f.img) d.addImage(f.img, "PNG", X + 2, y, a - 6, ((a - 6) * 200) / 640);
      const l = y + 24;
      d.setDrawColor(90);
      d.line(X, l, X + a - 4, l);
      d.setFontSize(9);
      d.setFont("helvetica", "bold");
      d.text(lim(f.nombre || "Pendiente de firma"), X, l + 4.5);
      d.setFont("helvetica", "normal");
      d.text(lim(f.rol), X, l + 9);
    });
    y += 38;
  }
  const n = d.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    d.setPage(i);
    d.setFontSize(8);
    d.setTextColor(110);
    d.text(lim(op.pie || `Generado el ${new Date().toLocaleString("es-BO")}`), m, h - 9);
    d.text(`Página ${i} de ${n}`, w - m, h - 9, { align: "right" });
  }
  return d.output("blob");
}

async function aJpg(f) {
  let b;
  if (f.assetId && f.thumbId) b = await (await fetch(api.archivos.url(f.thumbId))).blob();
  else b = await B.blobDe(f);
  const m = await B.miniatura(b, 640);
  const u = await new Promise((r, x) => {
      const q = new FileReader();
      q.onload = () => r(q.result);
      q.onerror = x;
      q.readAsDataURL(m);
    }),
    i = new Image();
  await new Promise((r, x) => {
    i.onload = r;
    i.onerror = x;
    i.src = u;
  });
  return { u, w: i.naturalWidth, h: i.naturalHeight };
}

const DIC = k => (T.TECHO.dictamen.find(d => d[0] === k) || ["", "Pendiente"])[1];

export function secciones(tipo, x) {
  const p = x.p,
    i = x.insp || {},
    t = i.techo || {},
    g = i.general || {},
    D = O.fuentesDe(p.id).D,
    eq = De("equipos", p.id),
    out = [];
  out.push({
    t: "Identificación",
    kv: [
      ["Cliente", p.cliente],
      ["Proyecto", p.codigo],
      ["Dirección", `${p.direccion}${p.municipio ? ", " + p.municipio : ""}`],
      ["Potencia instalada", `${D.kwp ? num(D.kwp) : p.kwp || "-"} kWp · ${p.tipo}`],
      [
        "Equipos principales",
        `${D.n_pan || "-"} paneles ${p.panel || ""}; ${D.n_inv || "-"} inversor(es) ${p.inversor || ""}${+p.bateria_kwh ? "; batería " + p.bateria_kwh + " kWh" : ""}`,
      ],
      ["Responsable técnico", `${p.responsable || "-"}${p.registro ? " · Reg. " + p.registro : ""}`],
      ["Supervisor", p.supervisor || "-"],
    ],
  });
  const serie = {
      t: "Equipos y números de serie",
      head: ["Tipo", "Marca", "Modelo", "Serie", "Estado"],
      body: eq.map(e => [e.tipo, e.marca, e.modelo, e.serie, e.estado]),
    },
    rec = De("compras", p.id).flatMap(c => (c.recepciones || []).map(r => ({ c, r })));
  const tr = fil =>
      rec.flatMap(({ r }) =>
        r.items
          .filter(fil)
          .map(q => [f10(r.fecha), r.factura, q.desc, `${num(q.sol)} ${q.u}`, num(q.ok), num(q.mal), num(q.falta), r.resultado])
      ),
    hr = ["Fecha", "Documento", "Material", "Solicitado", "Aceptado", "Dañado", "Faltante", "Resultado"];
  const pru = {
    t: "Pruebas",
    head: ["Prueba", "Circuito", "Límite", "Medido", "Resultado", "Instrumento", "Fuente del criterio"],
    body: x.pruebas.map(q => {
      const k = T.PRUEBAS.find(z => z.k === q.tipo);
      return [
        k.nombre,
        q.circuito,
        k.cmp === "conforme"
          ? "Conforme"
          : [
              q.min !== null && q.min !== undefined ? ">= " + num(q.min) : "",
              q.max !== null && q.max !== undefined ? "<= " + num(q.max) : "",
            ]
              .filter(Boolean)
              .join(" y ") +
            " " +
            k.u,
        k.cmp === "conforme" ? q.conforme : `${num(q.medido)} ${k.u}`,
        N.resultado(q),
        [q.instrumento, q.serieInst].filter(Boolean).join(" / "),
        q.fuente,
      ];
    }),
  };
  const obs = {
    t: "Observaciones pendientes",
    head: ["Observación", "Responsable", "Fecha límite", "Estado"],
    body: x.obs.map(o => [o.texto, o.responsable, f10(o.limite), o.estado]),
  };
  const cam = {
    t: "Órdenes de cambio",
    head: ["Código", "Situación", "Etapa", "Impacto Bs", "Días"],
    body: x.cambios.map(c => [
      c.codigo,
      c.tipo,
      c.rechazado ? "Rechazado" : T.PASOS_CAMBIO[c.paso - 1],
      num(c.impEco),
      num(c.impCron),
    ]),
  };
  const fot = (...c) => ({ t: "Fotografías", fotos: x.fotos.filter(f => c.includes(f.cat) && !f.anulada).slice(0, 9) });
  const inc = {
    head: ["Fecha", "Clasificación", "Severidad", "Descripción", "Medidas", "Estado"],
    body: De("incidentes", p.id).map(q => [`${f10(q.fecha)} ${q.hora || ""}`, q.clase, q.severidad, q.desc, q.medidas, q.estado]),
  };
  const tec = {
    t: "Auditoría de techo",
    kv: [
      ["Estructura", t.estructura],
      ["Correas / vigas", `${t.correas || "-"} / ${t.vigas || "-"}`],
      ["Separación entre apoyos", t.separacion ? num(t.separacion) + " m" : "-"],
      ["Corrosión / filtraciones", `${t.corrosion || "-"} / ${t.filtraciones || "-"}`],
      ["Fisuras / deformaciones", `${t.fisuras || "-"} / ${t.deformaciones || "-"}`],
      ["Capacidad estructural", t.capacidad],
      ["Riesgo de desprendimiento", t.desprendimiento],
      ["Necesita refuerzo", t.refuerzo],
      ["Clasificación", DIC(t.dictamen)],
      ["Habilita la instalación", N.techoHabilita(t) ? "Sí" : "No"],
      [
        "Validación estructural",
        t.validacion ? `${t.validacion.nombre}, reg. ${t.validacion.registro}. ${t.validacion.sustento}` : "No registrada",
      ],
      ["Observaciones", t.obs || "-"],
    ],
  };
  const M = {
    REC_EQ: () => [{ t: "Equipos recibidos", head: hr, body: tr(q => q.cod.startsWith("EQ")) }, serie, fot("MATERIALES")],
    REC_MAT: () => [{ t: "Materiales recibidos", head: hr, body: tr(q => !q.cod.startsWith("EQ")) }, fot("MATERIALES")],
    INSP: () => [
      {
        t: "Inspección general",
        kv: [
          ["Fecha", f10(g.fecha)],
          ["Inspeccionó", g.tecnico],
          ["Cubierta", `${g.cubierta || "-"} · ${g.material || ""}`],
          ["Pendiente y orientación", `${num(g.pendiente)}° · ${g.orientacion || "-"}`],
          ["Superficie / altura", `${num(g.superficie)} m² / ${num(g.altura)} m`],
          ["Conservación", g.conservacion],
          ["Accesibilidad", g.acceso || "-"],
          ["Inversor / tablero", `${g.ub_inv || "-"} / ${g.ub_tab || "-"}`],
          ["Observaciones", g.obs || "-"],
        ],
      },
      {
        t: "Diferencias con el proyecto",
        head: ["Dato", "Proyecto", "Medido", "Unidad"],
        body: O.fuentesDe(p.id).dif.map(d => [d.et, num(d.p), num(d.i), d.u]),
      },
      {
        t: "Sombras y obstáculos",
        head: ["Elemento", "Ubicación", "Hora", "Afectación", "Acción", "Permiso"],
        body: (i.sombras || []).map(s => [s.tipo, s.ubicacion, s.hora, s.afecta, s.accion, s.permiso || "-"]),
      },
      fot("INMUEBLE", "SOMBRAS"),
    ],
    TECHO: () => [tec, fot("TECHO", "CUBIERTA")],
    INICIO: () => [
      {
        t: "Condiciones de inicio",
        kv: [
          ["Diseño definitivo", (x.comp || {}).diseno ? "Aprobado por " + x.comp.diseno.nombre : "Sin aprobar"],
          ["Techo", N.techoHabilita(t) ? "Habilitado" : "No habilitado"],
          ["Inicio programado", f10(p.inicio)],
          ["Conclusión estimada", f10(p.fin)],
          ["Seguridad", x.segs.some(s => s.autorizado) ? "Checklist autorizado" : "Sin checklist autorizado"],
        ],
      },
      {
        t: "Cuadrilla",
        head: ["Nombre", "Cargo", "Altura vigente hasta", "Eléctrico vigente hasta"],
        body: (p.cuadrilla || [])
          .map(q => G("personal", q))
          .filter(Boolean)
          .map(q => [
            q.nombre,
            q.cargo,
            q.capAltura === "Sí" ? f10(q.venceAltura) : "No",
            q.capElec === "Sí" ? f10(q.venceElec) : "No",
          ]),
      },
    ],
    PROV: () => [
      serie,
      pru,
      obs,
      {
        txt: "La entrega provisional deja el sistema en operación. Las observaciones listadas quedan pendientes y deben resolverse antes de la entrega definitiva.",
      },
      fot("PROVISIONAL", "PUESTA"),
    ],
    DEF: () => [
      serie,
      { ...obs, t: "Observaciones resueltas", body: x.obs.map(o => [o.texto, o.responsable, f10(o.limite), o.estado]) },
      {
        txt: "Las observaciones de la entrega provisional fueron resueltas. El cliente recibe la instalación en forma definitiva, con su documentación técnica y garantías.",
      },
      fot("DEFINITIVA"),
    ],
    MARCHA: () => [
      {
        t: "Puesta en marcha",
        kv: [
          [
            "Autorización de conexión",
            p.autoriza_cre
              ? `${p.autoriza_cre.ref} (${f10(p.autoriza_cre.fecha)})`
              : p.tipo === "Off-grid"
                ? "No corresponde"
                : "No registrada",
          ],
        ],
      },
      pru,
      serie,
      fot("PUESTA"),
    ],
    PRUEBAS: () => [pru, fot("PRUEBAS")],
    CONF: () => [
      serie,
      {
        txt: "El cliente declara que recibió la explicación de funcionamiento, monitoreo, mantenimiento y medidas de seguridad del sistema, y manifiesta su conformidad con lo ejecutado, salvo las observaciones anotadas en este documento.",
      },
    ],
    OBS: () => [
      { ...obs, body: x.obs.filter(o => o.estado !== "Resuelta").map(o => [o.texto, o.responsable, f10(o.limite), o.estado]) },
    ],
    DEVOL: () => [
      {
        t: "Herramientas",
        head: ["Herramienta", "Cantidad", "Responsable", "Entrega", "Devolución", "Estado"],
        body: De("herramientas", p.id).map(q => [
          q.nombre,
          num(q.cant),
          q.responsable,
          f10(q.fecha),
          f10(q.devuelta),
          q.estadoDev || "Pendiente",
        ]),
      },
    ],
    INCID: () => [{ t: "Incidentes", ...inc }, fot("INCIDENTES")],
    DANOS: () => [
      {
        t: "Daños",
        head: ["Fecha", "Equipo", "Serie", "Origen", "Descripción", "Valor Bs", "Repone", "Estado"],
        body: De("danos", p.id).map(q => [f10(q.fecha), q.equipo, q.serie, q.causante, q.desc, num(q.valor), q.repone, q.estado]),
      },
      fot("INCIDENTES"),
    ],
    CAMBIO: () => [
      cam,
      ...x.cambios.map(c => ({
        t: c.codigo,
        kv: [
          ["Situación", c.tipo],
          ["Descripción", c.desc],
          ["Justificación", c.justifica],
          ["Solución", c.solucion],
          ["Afecta el diseño", c.afecta],
          ["Impacto técnico", c.impTec || "-"],
          ["Costo / plazo", `Bs ${num(c.impEco)} / ${num(c.impCron)} días`],
          ["Asume el costo", c.paga || "-"],
          ["Materiales", (c.items || []).map(q => `${q.desc}: ${q.cant}`).join("; ") || "-"],
          [
            "Aprobación técnica",
            c.aprobTec ? `${c.aprobTec.nombre}, reg. ${c.aprobTec.registro}, ${f10(c.aprobTec.fecha)}` : "Pendiente",
          ],
          ["Aprobación regulatoria", c.reg === "Sí" ? (c.aprobReg ? c.aprobReg.ref : "Pendiente") : "No requiere"],
        ],
      })),
    ],
    CIERRE: () => {
      const pr = O.presup(p.id);
      return [
        {
          t: "Resultado",
          kv: [
            ["Avance", x.avance + " %"],
            ["Presupuesto aprobado", (x.comp || {}).aprobado ? "Bs " + num(x.comp.aprobado.total) : "Sin aprobar"],
            ["Presupuesto con cambios", "Bs " + num(pr.final)],
            ["Materiales y equipos recibidos", "Bs " + num(O.ejecutado(p.id))],
            ["Fotografías", x.fotos.filter(f => !f.anulada).length],
            ["Jornadas registradas", De("jornadas", p.id).length],
            ["Incidentes", inc.body.length],
          ],
        },
        {
          t: "Hitos",
          head: ["N", "Hito", "Inicio", "Fin", "Validación"],
          body: T.HITOS.filter(h => N.aplica(h, p)).map(h => {
            const d = x.hitos.get(h.n) || {};
            return [h.n, h.nombre, f10(d.inicio), f10(d.fin), d.validado ? f10(d.validado.fecha) : "Pendiente"];
          }),
        },
        serie,
        pru,
        cam,
        obs,
      ];
    },
  };
  return [...out, ...M[tipo]()].map(s => (s.fotos ? { t: s.fotos.length ? s.t : "", fotosId: s.fotos.map(f => f.id) } : s));
}
