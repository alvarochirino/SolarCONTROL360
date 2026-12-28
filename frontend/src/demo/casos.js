/**
 * Demostración · seis viviendas.
 */
import { B, DOCS, O } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, S } from "../base/estado.js";
import { nid } from "../base/formato.js";
import { A, F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { d, lamina, r2, rubrica } from "./laminas.js";

const REL = {
  1: -20,
  2: -17,
  3: -17,
  4: -13,
  5: -12,
  6: -9,
  7: -3,
  8: 0,
  9: 0,
  10: 1,
  11: 1,
  12: 2,
  13: 2,
  14: 2,
  15: 3,
  16: 3,
  17: 3,
  18: 4,
  19: 4,
  20: 4,
  21: 5,
  22: 5,
  23: 5,
  24: 9,
  25: 12,
};

export const CASOS = [
  {
    n: 1,
    cli: "Familia Rojas (demo)",
    dir: "Calle de ejemplo 12, zona Equipetrol",
    mun: "Santa Cruz de la Sierra",
    zona: "Norte",
    lat: -17.7672,
    lon: -63.1954,
    tipo: "On-grid",
    pan: 10,
    str: 1,
    kw: 5,
    bat: 0,
    hasta: 9,
    s: -2,
    cub: "Calamina trapezoidal",
    ori: "Norte",
    dc: [15, 22],
    sep: [1.2, 0.9],
  },
  {
    n: 2,
    cli: "Familia Méndez (demo)",
    dir: "Condominio de ejemplo, lote 8, Urubó",
    mun: "Porongo",
    zona: "Urubó",
    lat: -17.756,
    lon: -63.234,
    tipo: "Híbrida",
    pan: 16,
    str: 2,
    kw: 8,
    bat: 2,
    kwh: 5,
    hasta: 2,
    s: 15,
    cub: "Teja cerámica",
    ori: "Noreste",
    dc: [18, 24],
    sep: [1.2, 1],
    duda: 1,
  },
  {
    n: 3,
    cli: "Familia Suárez (demo)",
    dir: "Barrio de ejemplo, manzana 4, Plan Tres Mil",
    mun: "Santa Cruz de la Sierra",
    zona: "Sur",
    lat: -17.833,
    lon: -63.133,
    tipo: "On-grid",
    pan: 6,
    str: 1,
    kw: 3,
    bat: 0,
    hasta: 5,
    s: 6,
    cub: "Calamina ondulada",
    ori: "Norte",
    dc: [12, 14],
    sep: [1.2, 1.1],
  },
  {
    n: 4,
    cli: "Familia Vaca (demo)",
    dir: "Avenida de ejemplo 230",
    mun: "Montero",
    zona: "Norte integrado",
    lat: -17.339,
    lon: -63.252,
    tipo: "Híbrida",
    pan: 12,
    str: 2,
    kw: 6,
    bat: 1,
    kwh: 5,
    hasta: 23,
    s: -9,
    cub: "Losa de hormigón",
    ori: "Norte",
    dc: [16, 19],
    sep: [1.2, 1.2],
  },
  {
    n: 5,
    cli: "Familia Chávez (demo)",
    dir: "Camino vecinal de ejemplo, km 3",
    mun: "Samaipata",
    zona: "Valles",
    lat: -18.179,
    lon: -63.874,
    tipo: "Off-grid",
    pan: 8,
    str: 1,
    kw: 5,
    bat: 3,
    kwh: 5,
    hasta: 25,
    s: -60,
    cub: "Calamina trapezoidal",
    ori: "Noroeste",
    dc: [14, 14],
    sep: [1.2, 1.2],
  },
  {
    n: 6,
    cli: "Familia Justiniano (demo)",
    dir: "Calle de ejemplo 5, cerca de la plaza",
    mun: "Buena Vista",
    zona: "Norte integrado",
    lat: -17.459,
    lon: -63.659,
    tipo: "On-grid",
    pan: 8,
    str: 1,
    kw: 4,
    bat: 0,
    hasta: 0,
    s: 26,
    cub: "Calamina trapezoidal",
    ori: "Norte",
    dc: [15, 15],
    sep: [1.2, 1.2],
  },
];

const PRE = { EQ: 900, ES: 45, DC: 14, AC: 22, PR: 160, PT: 35, CA: 12, HE: 0, SE: 0, CO: 20, MO: 250 };

const ESP = {
  "EQ-01": 1150,
  "EQ-02": 6800,
  "EQ-03": 11500,
  "EQ-05": 14800,
  "ES-01": 210,
  "ES-02": 18,
  "ES-04": 24,
  "ES-08": 2,
  "ES-09": 5,
  "MO-03": 1500,
  "AC-03": 380,
  "AC-04": 420,
};

export async function personal() {
  const o = [];
  for (const [n, c, e, el, al, j] of [
    ["Marcelo Demo", "Supervisor de obra", "Electricidad", 300, 300, "Sí"],
    ["Rosa Demo", "Directora técnica", "Ingeniería eléctrica", 420, 300, "No"],
    ["Juan Demo", "Técnico instalador", "Montaje en altura", 200, 240, "Sí"],
    ["Luis Demo", "Técnico instalador", "Electricidad", 200, 180, "No"],
    ["Carla Demo", "Técnica instaladora", "Baterías e inversores", 260, 210, "No"],
    ["Elena Demo", "Responsable de seguridad", "Seguridad industrial", 330, 330, "No"],
    ["Pedro Demo", "Encargado de almacén", "Inventarios", 0, 0, "No"],
    ["Diego Demo", "Ayudante", "Montaje", 0, -20, "No"],
  ]) {
    const id = nid("PER"),
      i = o.length + 1;
    o.push(id);
    await B.encolar(`identidades/${id}`, {
      ci: "DEMO-" + String(i).padStart(3, "0"),
      tipo: "personal",
      demo: true,
      por: S.uid,
      en: new Date().toISOString(),
    });
    await guardar("personal", {
      id,
      demo: true,
      nombre: n,
      cargo: c,
      especialidad: e,
      empresa: "ARQPLAN SOLAR",
      telefono: "000-000" + i,
      jefe: j,
      certs: el || al ? "Certificado de demostración" : "",
      capElec: el ? "Sí" : "No",
      venceElec: el ? d(el) : "",
      capAltura: al ? "Sí" : "No",
      venceAltura: al ? d(al) : "",
      activo: "Sí",
      tieneCI: true,
      ciPor: S.uid,
    });
  }
  return o;
}

export async function caso(k, per) {
  const id = "Pdemo" + k.n + Date.now().toString(36),
    q = { proyectoId: id },
    cod = "SC-DEMO-00" + k.n,
    D = n => d(k.s + REL[n]),
    hoy = d(0),
    ya = n => k.hasta >= n,
    cu = [per[0], per[2], per[3], ...(k.bat ? [per[4]] : [])],
    sup = "Marcelo Demo",
    dir = "Rosa Demo",
    kwp = r2(k.pan * 0.55),
    i = (k.kw * 1000) / 220,
    brk = [16, 20, 25, 32, 40, 50, 63].find(b => b >= i * 1.25),
    sec = brk <= 20 ? 5.26 : brk <= 32 ? 8.36 : 13.28,
    ns = k.pan / k.str;
  const pro = {
    n_pan: k.pan,
    pan_w: 550,
    pan_riel: 1.134,
    filas: 2,
    n_str: k.str,
    vmp: 41.9,
    imp: 13.13,
    isc: 14,
    n_inv: 1,
    kw_inv: k.kw,
    n_micro: 0,
    n_opt: 0,
    n_bat: k.bat,
    kwh_bat: k.kwh || 0,
    fases: 1,
    v_red: 220,
    d_dc: k.dc[0],
    d_ac: 10,
    d_pt: 6,
    sec_dc: 4,
    sec_ac: sec,
    int_ac: brk,
    sep_apoyo: k.sep[0],
    barra: 4.2,
    torn_sop: 2,
    correa: 1,
    pe_mod: 1,
    n_jab: k.bat ? 2 : 1,
    cuadrilla: cu.length,
    dias: 5,
  };
  await B.encolar(`identidades/C-${id}`, {
    ci: "DEMO-C" + k.n,
    tipo: "cliente",
    demo: true,
    por: S.uid,
    en: new Date().toISOString(),
  });
  let p = await guardar("proyectos", {
    id,
    demo: true,
    codigo: cod,
    contrato: "CTR-DEMO-" + k.n,
    cliente: k.cli,
    telefono: "000-100" + k.n,
    tieneCI: true,
    ciPor: S.uid,
    direccion: k.dir,
    municipio: k.mun,
    zona: k.zona,
    lat: k.lat,
    lon: k.lon,
    tipo: k.tipo,
    kwp,
    bateria_kwh: k.bat * (k.kwh || 0),
    panel: "Genérico 550 Wp",
    inversor: `Genérico ${k.kw} kW${k.bat ? " híbrido" : ""}`,
    tension: "220 V monofásico",
    responsable: dir,
    registro: "RNI-DEMO",
    supervisor: sup,
    fecha_insp: D(2),
    inicio: D(8),
    fin: D(25),
    cuadrilla: cu,
    aprobacion_cre: k.tipo === "Off-grid" ? "No corresponde (aislado)" : k.hasta ? `CRE-DEMO-${k.n}` : "",
    autoriza_cre: ya(21) && k.tipo !== "Off-grid" ? { ref: `CONEXION-DEMO-${k.n}`, fecha: D(20), por: S.uid } : null,
    pro,
  });
  const pdf = await DOCS.docPdf("Proyecto fotovoltaico presentado a la CRE", p, [
    {
      t: "Generador",
      kv: [
        ["Paneles", `${k.pan} módulos de 550 Wp, Vmp 41,9 V, Imp 13,13 A, Isc 14,0 A, 2 filas`],
        ["Strings", `${k.str} de ${ns} módulos`],
        ["Inversor", `1 inversor de ${k.kw} kW, monofásico 220 V`],
        ["Baterías", k.bat ? `${k.bat} de ${k.kwh} kWh, litio ferrofosfato` : "No corresponde"],
      ],
    },
    {
      t: "Instalación",
      kv: [
        ["Recorrido DC", `${k.dc[0]} m, cable solar 4 mm²`],
        ["Recorrido AC", `10 m, conductor ${sec} mm²`],
        ["Interruptor AC", `${brk} A bipolar`],
        ["Puesta a tierra", `${pro.n_jab} jabalina(s) a 6 m`],
        ["Estructura", "Riel de aluminio de 4,2 m sobre apoyos cada 1,20 m"],
        ["Ubicación de equipos", "Inversor en garaje; tablero al ingreso"],
      ],
    },
  ]);
  await B.agregarArchivo("documentos", new File([pdf], `${cod} Proyecto CRE.pdf`, { type: "application/pdf" }), {
    ...q,
    tipo: "Proyecto presentado a la CRE",
    desc: "Documento ficticio",
    ref: "",
  });
  await guardar("extracciones", {
    id,
    ...q,
    textos: {
      paneles: `${k.pan} módulos monocristalinos de 550 Wp`,
      inversores: `1 inversor de ${k.kw} kW con 2 MPPT`,
      baterias: k.bat ? `${k.bat} x ${k.kwh} kWh LFP con BMS integrado` : "No corresponde",
      protecciones: `Interruptor AC ${brk} A, diferencial 30 mA, SPD tipo 2 en DC y AC, seccionador DC`,
      conductores: `Cable solar 4 mm²; AC ${sec} mm² cobre`,
      canalizaciones: "Conduit resistente a UV en exterior",
      estructura: "Riel de aluminio con soportes sobre apoyos",
      tierra: `${pro.n_jab} jabalina(s) de 2,40 m, objetivo 10 ohm o menos`,
      ubicacion: "Inversor en garaje, tablero al ingreso",
      faltantes: "El plano no indica el recorrido exacto de la canalización.",
    },
    validado: ya(1) ? { nombre: dir, registro: "RNI-DEMO", por: S.uid, fecha: D(1) } : null,
  });
  const foto = async (cat, desc, ref, et, f, tipo) => {
    const x = await B.agregarArchivo("fotos", await lamina(cat), {
      ...q,
      cat,
      desc,
      obs: "Imagen ilustrativa",
      tipo: tipo || "Avance",
      ref,
      etapa: et,
      cliente: ["PANELES", "INVERSOR", "PUESTA", "PROVISIONAL", "DEFINITIVA", "INMUEBLE"].includes(cat),
    });
    await guardar("fotos", { ...x, fecha: f + "T10:15:00", fechaOrigen: "Demostración", lat: k.lat, lon: k.lon });
  };
  /* inspección */
  if (ya(2)) {
    const so = nid("SOM");
    await foto("INMUEBLE", "Fachada y techo", "inspeccion", 2, D(2), "Antes");
    await foto("TECHO", "Techo antes de intervenir", "techo", 3, D(2), "Antes");
    await foto("CUBIERTA", "Correas y apoyos", "techo", 3, D(2), "Medición");
    await foto("SOMBRAS", "Árbol en lindero oeste", so, 2, D(2));
    await guardar("inspecciones", {
      id,
      ...q,
      medidas: { d_dc: k.dc[1], d_ac: 10, d_pt: 6, sep_apoyo: k.sep[1], filas: 2, n_pan: k.pan },
      general: {
        fecha: D(2),
        tecnico: "Juan Demo",
        cubierta: k.cub,
        material: k.cub.startsWith("Cal")
          ? "Acero galvanizado"
          : k.cub.startsWith("Teja")
            ? "Cerámica sobre madera"
            : "Hormigón armado",
        pendiente: k.cub.startsWith("Losa") ? 2 : 14,
        orientacion: k.ori,
        superficie: Math.round(k.pan * 4.2),
        conservacion: k.duda ? "Regular" : "Bueno",
        acceso: "Escalera por patio lateral",
        altura: 4.2,
        ub_inv: "Garaje, muro este, a la sombra",
        ub_bat: k.bat ? "Garaje, gabinete ventilado" : "No corresponde",
        ub_tab: "Ingreso principal",
        obs: "El recorrido real de la canalización rodea el patio.",
      },
      techo: {
        fecha: D(3),
        tecnico: "Juan Demo",
        estructura: k.cub.startsWith("Losa")
          ? "Losa alivianada"
          : k.cub.startsWith("Teja")
            ? "Cabios de madera"
            : "Correas metálicas",
        soporte: k.cub.startsWith("Teja") ? "Madera" : k.cub.startsWith("Losa") ? "Hormigón" : "Perfil C",
        correas: "Bueno",
        vigas: k.duda ? "No verificado" : "Bueno",
        separacion: k.sep[1],
        espesor: k.cub.startsWith("Losa") ? "20 cm" : "Perfil 80 x 40 x 2 mm",
        corrosion: "Leve",
        filtraciones: k.duda ? "Moderada" : "No",
        fisuras: "No",
        deformaciones: "No",
        fijaciones: "Tornillo autoperforante existente",
        capacidad: k.duda ? "Pendiente de verificar" : "Documentada",
        accesos: "Patio lateral",
        circulacion: "Sólo sobre los apoyos marcados",
        desprendimiento: "Bajo",
        refuerzo: "No",
        dictamen: k.duda ? "APTO" : "APTO_OBS",
        obs: k.duda ? "Hay una mancha de humedad junto a la cumbrera." : "Tratar corrosión leve en el borde.",
        validacion: null,
      },
      sombras: [
        {
          id: so,
          tipo: "Árbol",
          ubicacion: "Lindero oeste",
          fecha: D(2),
          hora: "16:10",
          extension: 3,
          afecta: "Baja",
          accion: "Solicitar poda",
          propietario: "Vecino",
          permiso: ya(9) ? "Nota de conformidad del vecino (demo)" : "",
          obs: "Afecta después de las cuatro de la tarde.",
        },
      ],
    });
  }
  /* diseño, cómputo y compras */
  if (ya(5)) {
    const aj = {};
    O.catalogo().forEach(
      m =>
        (aj[m.cod] = {
          precio: ESP[m.cod] ?? PRE[m.cat] ?? 10,
          proveedor: ["HE", "SE", "MO"].includes(m.cat) ? "" : "Proveedor Demo A",
          marca: m.cat === "EQ" ? "Genérica" : "",
          obs: "Precio de demostración",
        })
    );
    if (k.cub.startsWith("Losa"))
      aj["ES-10"] = {
        ...aj["ES-10"],
        cant: 40,
        sustento: "Dos anclajes por apoyo sobre losa, según detalle estructural de demostración.",
      };
    await guardar("computos", {
      id,
      ...q,
      version: 1,
      dis: {},
      ajustes: aj,
      impuesto: 0,
      contingencia: 5,
      reserva: 0,
      diseno: {
        nombre: dir,
        registro: "RNI-DEMO",
        nota: "Se acepta el recorrido medido en sitio.",
        por: S.uid,
        fecha: D(4),
        dif: 2,
      },
    });
    await A.aprobarcomputo(id);
    const c = G("computos", id);
    await guardar("computos", {
      ...c,
      aprobado: { ...c.aprobado, fecha: D(5) },
      versiones: c.versiones.map(v => ({ ...v, fecha: D(5) })),
    });
    const fal = O.lineas(id).filter(l => l.falta > 0 && !["MO", "HE", "SE"].includes(l.cat)),
      item = l => ({
        cod: l.cod,
        desc: l.desc,
        u: l.u,
        spec: l.spec,
        marca: l.marca,
        modelo: l.modelo,
        cant: l.falta,
        precio: l.precio,
        ok: 0,
        mal: 0,
      }),
      hist = n =>
        [1, 2, 3, 4, 5, 6, 7]
          .filter(x => x <= n && (x !== 6 || n === 6))
          .map(x => ({ paso: x, por: S.uid, fecha: x > 5 ? D(7) : D(6), nota: "" }));
    const compra = async (j, ls, paso) => {
      const it = ls.map(item),
        tot = r2(it.reduce((a, x) => a + x.cant * x.precio, 0)),
        rid = nid("REC"),
        rec = [];
      if (paso >= 6) {
        const parcial = paso === 6;
        it.forEach(x => {
          x.ok = parcial && x.cod === "EQ-01" ? x.cant - 1 : x.cant;
          x.mal = parcial && x.cod === "EQ-01" ? 1 : 0;
        });
        const f = D(7) > hoy ? hoy : D(7);
        rec.push({
          id: rid,
          proveedor: "Proveedor Demo A",
          factura: `F-DEMO-${k.n}${j}`,
          fecha: f,
          hora: "09:30",
          responsable: "Pedro Demo",
          resultado: parcial ? "Aceptación parcial" : "Aceptación total",
          obs: parcial ? "Un panel llegó con el vidrio roto. El proveedor lo repone." : "Sin diferencias",
          por: S.uid,
          items: it.map(x => ({
            cod: x.cod,
            desc: x.desc,
            u: x.u,
            sol: x.cant,
            ok: x.ok,
            mal: x.mal,
            falta: r2(x.cant - x.ok),
            precio: x.precio,
            marca: x.marca,
            modelo: x.modelo,
            series: [],
          })),
        });
        for (const x of it)
          await guardar("movimientos", {
            id: nid("MOV"),
            demo: true,
            cod: x.cod,
            cant: x.ok,
            destino: id,
            motivo: `Recepción F-DEMO-${k.n}${j}`,
            ref: rid,
            fecha: f,
          });
        await foto("MATERIALES", "Materiales recibidos", rid, 7, f);
      }
      await guardar("compras", {
        id: nid("CMP"),
        ...q,
        codigo: `${cod}/C${j}`,
        items: it,
        paso,
        nota: "Entregar en obra",
        necesaria: D(7),
        historial: hist(paso),
        ...(paso >= 4
          ? {
              cotizaciones: [
                { p: "Proveedor Demo A", m: tot, z: 5 },
                { p: "Proveedor Demo B", m: r2(tot * 1.06), z: 3 },
              ],
            }
          : {}),
        ...(paso >= 5 ? { proveedor: "Proveedor Demo A", oc: `OC-DEMO-${k.n}${j}`, entrega: D(7) } : {}),
        recepciones: rec,
      });
    };
    const eq = fal.filter(l => l.cat === "EQ"),
      ot = fal.filter(l => l.cat !== "EQ");
    if (ya(7)) {
      await compra(1, eq, 7);
      await compra(2, ot, 7);
    } else {
      await compra(1, eq, 6);
      await compra(2, ot.slice(0, 14), 5);
      await compra(3, ot.slice(14, 26), 2);
    }
    const inst = n => (ya(n) ? "Instalado" : "Recibido"),
      E = [
        ...Array.from({ length: ya(7) ? k.pan : k.pan - 1 }, (_, x) => [
          "Panel solar",
          "550 Wp",
          "PV",
          x + 1,
          inst(10),
          "550 W",
          "",
          144,
        ]),
        ["Inversor", `${k.kw} kW`, "INV", 1, inst(13), k.kw + " kW", "", 60],
        ...Array.from({ length: k.bat }, (_, x) => [
          "Batería",
          `LFP ${k.kwh} kWh`,
          "BAT",
          x + 1,
          inst(14),
          "",
          k.kwh + " kWh",
          120,
        ]),
        ["Medidor", "Inteligente bidireccional", "MED", 1, inst(17), "", "", 24],
      ];
    for (const [t, mo, x, y, es, po, ca, ga] of E)
      await guardar("equipos", {
        id: nid("EQP"),
        ...q,
        tipo: t,
        fabricante: "Fabricante Demo",
        marca: "Genérica",
        modelo: mo,
        serie: `DEMO${k.n}-${x}-${String(y).padStart(3, "0")}`,
        potencia: po,
        capacidad: ca,
        fechaFab: D(1),
        fechaRec: D(7) > hoy ? hoy : D(7),
        proveedor: "Proveedor Demo A",
        garantia: ga,
        ubicacion: t === "Panel solar" ? `Techo, fila ${y > (ns * k.str) / 2 ? 2 : 1}` : "Garaje",
        estado: es,
        historial: [
          { f: D(7) > hoy ? hoy : D(7), t: `Recibido con F-DEMO-${k.n}1`, por: S.uid },
          ...(es === "Instalado" ? [{ f: D(13), t: "Instalado", por: S.uid }] : []),
        ],
      });
  }
  /* obra: seguridad, bloqueo, jornadas, herramientas */
  if (ya(8)) {
    const ck = {};
    T.CHECK.forEach(c => (ck[c[0]] = "SI"));
    const fin = Math.min(0, k.s + 5),
      act = [
        "Señalización, replanteo y fijación de soportes.",
        "Montaje de paneles y canalización DC.",
        "Tendido DC e instalación del inversor.",
        "Protecciones, puesta a tierra y conexionado.",
        "Inspección de calidad y pruebas eléctricas.",
        "Puesta en marcha, limpieza y entrega.",
      ];
    for (let n = k.s; n <= fin; n++) {
      await guardar("seguridad", {
        id: nid("SEG"),
        ...q,
        ...ck,
        terceros: "NA",
        fecha: d(n),
        responsable: "Elena Demo",
        ambitos: ["A", "E"],
        presentes: cu,
        obs: "Se colocó cinta en el patio y se avisó a la familia.",
        autorizado: { por: S.uid, fecha: d(n) + "T11:45:00.000Z" },
      });
      const j = nid("JOR"),
        ab = n === 0;
      if (n === k.s) await foto("CUADRILLA", "Cuadrilla completa con equipo de protección", j, 8, d(n));
      await guardar("jornadas", {
        id: j,
        ...q,
        fecha: d(n),
        responsable: sup,
        ingreso: "07:30",
        inicio: "08:00",
        pausa: ab ? "" : "12:00",
        retorno: ab ? "" : "13:00",
        cierre: ab ? "" : "17:00",
        presentes: cu,
        ausentes: n === k.s ? [per[7]] : [],
        actividades: ab ? "" : act[n - k.s],
      });
    }
    const her = nid("HER");
    await foto("HERRAMIENTAS", "Herramientas entregadas a la cuadrilla", her, 8, D(8));
    for (const [x, [h, s]] of [
      ["Taladro percutor", "TAL-01"],
      ["Multímetro CAT III 1000 V", "MUL-02"],
      ["Llave dinamométrica", "TOR-01"],
      ["Crimpadora MC4", "CRI-01"],
      ["Medidor de aislamiento", "AIS-01"],
    ].entries())
      await guardar("herramientas", {
        id: x ? nid("HER") : her,
        ...q,
        nombre: h,
        serie: s + "-DEMO",
        cant: 1,
        responsable: "Luis Demo",
        fecha: D(8),
        prevista: D(23),
        estado: "Buen estado",
        ...(ya(22)
          ? { devuelta: D(22), estadoDev: x === 2 ? "Desgaste normal" : "Buen estado", obsDev: "Revisada por almacén" }
          : {}),
      });
    const inc = nid("INC");
    await foto("INCIDENTES", "Paso obstruido junto a la escalera", inc, 9, D(9), "Daño");
    await guardar("incidentes", {
      id: inc,
      ...q,
      clase: "Condición insegura",
      severidad: "Media",
      fecha: D(9),
      hora: "10:20",
      ubicacion: "Patio lateral",
      personas: "Ninguna lesionada",
      desc: "Había materiales en la zona de paso de la escalera.",
      medidas: "Se despejó el paso y se delimitó el área.",
      responsable: "Elena Demo",
      limite: D(9),
      estado: "Resuelto",
      resuelto: D(9),
    });
    if (k.n === 1)
      await guardar("incidentes", {
        id: nid("INC"),
        ...q,
        clase: "Casi accidente",
        severidad: "Alta",
        fecha: d(0),
        hora: "09:10",
        ubicacion: "Techo, borde norte",
        personas: "Juan Demo",
        desc: "Una llave sin atar resbaló hasta la canaleta. No hubo lesionados.",
        medidas: "Se repartieron correas para atar herramientas.",
        responsable: "Elena Demo",
        limite: d(1),
        estado: "En corrección",
        resuelto: "",
      });
    const dn = nid("DAN");
    await foto("INCIDENTES", "Marco rayado", dn, 10, D(10), "Daño");
    await guardar("danos", {
      id: dn,
      ...q,
      equipo: "Panel solar",
      serie: `DEMO${k.n}-PV-002`,
      causante: "Manipulación indebida",
      fecha: D(9),
      detecto: "Luis Demo",
      valor: 150,
      desc: "Rayón superficial en el marco, sin daño en el vidrio.",
      causa: "Apoyo sobre el piso sin protección",
      medida: "Se verificó el aislamiento y se protegió el acopio.",
      repone: "ARQPLAN Solar",
      estado: "Resuelto",
    });
    for (const [t, u, o, z] of [
      ["Cables expuestos", "Bajada junto al garaje", "Canalizar el tramo y señalizar.", 1],
      [
        "Vegetación que puede afectar la instalación",
        "Lindero oeste",
        "Solicitar poda a su propietario, con el permiso que corresponda.",
        0,
      ],
    ])
      await guardar("preventivos", {
        id: nid("PRE"),
        ...q,
        tipo: t,
        ubicacion: u,
        fecha: D(9),
        desc: "Detectado en el recorrido de supervisión.",
        orden: o,
        responsable: sup,
        limite: d(Math.max(k.s + 12, 3)),
        estado: z || ya(25) ? "Corregido" : "Abierto",
      });
  }
  const lot = [12, 13, ...(k.bat ? [14] : []), 15, 17, 19, 21].filter(ya);
  for (const n of lot)
    await guardar("loto", {
      id: nid("LOT"),
      ...q,
      hito: n,
      circuito: {
        12: "String 1",
        13: "Entrada DC del inversor",
        14: "Banco de baterías",
        15: "Tablero AC",
        17: "Salida AC del inversor",
        19: "String 1, pruebas",
        21: "Punto de conexión",
      }[n],
      tipo: n === 14 ? "DC baterías" : [15, 17, 21].includes(n) ? "AC" : "DC paneles",
      estado: n === 21 ? "Energizado" : "Desenergizado y verificado",
      tension: n === 21 ? 221 : 0,
      instrumento: "Multímetro MUL-02-DEMO",
      fecha: D(n),
      hora: "08:40",
      responsable: "Luis Demo",
      ...Object.fromEntries(
        T.LOTO.map(l => [l[0], n !== 21 || !["bloqueo", "etiqueta", "ausencia", "desconexion"].includes(l[0])])
      ),
      obs: "Instrumento comprobado antes y después de medir.",
    });
  /* pruebas */
  if (ya(19))
    for (const t of T.PRUEBAS) {
      if (t.cond && !k.bat) continue;
      const v = {
          torque: [12, 16, 14],
          continuidad: [null, 1, 0.2],
          aislamiento: [1, null, 48],
          tierra: [null, 10, 6.4],
          voc: [r2(ns * 46), r2(ns * 52), r2(ns * 49.9)],
          isc: [11, 15, 12.6],
          generacion: [r2(kwp * 0.5), k.kw, r2(kwp * 0.74)],
        }[t.k],
        cs = ["voc", "isc", "polaridad", "aislamiento"].includes(t.k)
          ? Array.from({ length: k.str }, (_, x) => "String " + (x + 1))
          : ["General"];
      for (const [y, c] of cs.entries()) {
        const pi = nid("PRU");
        if (t.k === "voc" && !y) await foto("PRUEBAS", "Medición de tensión de circuito abierto", pi, 19, D(19), "Medición");
        await guardar("pruebas", {
          id: pi,
          ...q,
          tipo: t.k,
          u: t.u,
          circuito: c,
          ...(v ? { min: v[0], max: v[1], medido: r2(v[2] * (1 - y * 0.01)) } : { conforme: "Sí" }),
          fuente: ["tierra", "continuidad"].includes(t.k)
            ? "Criterio del diseño aprobado (demo)"
            : "Ficha técnica del fabricante (demo)",
          instrumento: v ? "Equipo de medición demo" : "Inspección visual",
          serieInst: v ? "MED-DEMO-01" : "",
          calibra: d(180),
          responsable: "Luis Demo",
          fecha: D(19),
          obs: "Resultado de demostración",
        });
      }
    }
  /* cambios */
  if (ya(5)) {
    const oc = nid("OC"),
      ps = ya(23) ? 8 : ya(9) ? 2 : 1;
    await foto("INCIDENTES", "Recorrido real de la canalización", oc, 4, D(4), "Medición");
    await guardar("cambios", {
      id: oc,
      ...q,
      codigo: `${cod}/OC1`,
      tipo: "Cambio de recorrido de cables",
      responsable: sup,
      desc: `El recorrido DC real es de ${k.dc[1]} m y el proyecto indicaba ${k.dc[0]} m.`,
      justifica: "La canalización rodea el patio para no cruzar el acceso.",
      solucion: "Aumentar conduit y cable solar en el tramo exterior.",
      afecta: ps === 8 ? "Sí" : "No",
      reg: ps === 8 && k.tipo !== "Off-grid" ? "Sí" : "No",
      paso: ps,
      items: ps === 8 ? [{ cod: "CA-08", cant: 1, desc: 'Tubo metálico EMT de 3/4"' }] : [],
      historial: Array.from({ length: ps }, (_, x) => ({ paso: x + 1, por: S.uid, fecha: d(k.s - 12 + x) })),
      ...(ps >= 2 ? { impTec: "La caída de tensión DC se mantiene bajo el criterio.", impCron: 0 } : {}),
      ...(ps === 8
        ? {
            impEco: 36,
            paga: "ARQPLAN Solar",
            revision: "Diseño revisado y conforme.",
            aprobTec: { nombre: dir, registro: "RNI-DEMO", por: S.uid, fecha: d(k.s - 7) },
            ...(k.tipo !== "Off-grid" ? { aprobReg: { ref: `CRE-DEMO-OC${k.n}`, fecha: d(k.s - 6) } } : {}),
            ejecucion: "Tramo adicional instalado.",
            cierre: "Plano y memoria actualizados.",
          }
        : {}),
    });
  }
  /* hitos con sus fotografías */
  for (const h of T.HITOS) {
    if (!N.aplica(h, p)) continue;
    const n = h.n,
      b = { id: O.hid(id, n), ...q, n, prog: D(n), responsable: n < 6 ? dir : sup, obs: "" };
    if (ya(n)) {
      for (const c of h.fotos)
        if (!["INMUEBLE", "TECHO", "CUBIERTA", "MATERIALES"].includes(c)) await foto(c, h.nombre, b.id, n, D(n));
      await guardar("hitos", {
        ...b,
        estado: "VALIDADO",
        pct: 100,
        inicio: D(n),
        fin: D(n),
        obs: "Ejecutado según lo previsto.",
        validado: { por: S.uid, fecha: D(n) },
      });
    } else if (k.n === 1 && n === 10) {
      await foto("PANELES", "Primera fila de paneles", b.id, 10, d(0));
      await guardar("hitos", { ...b, estado: "INICIADO", pct: 60, inicio: D(10), obs: "Seis de diez paneles montados." });
    } else await guardar("hitos", { ...b, estado: "PENDIENTE", pct: 0 });
  }
  /* entrega */
  const acta = async (t, n, obs) => {
    const s = F.acta(id, t);
    if (!s) throw new Error("No se pudo emitir " + t);
    await s.guardar({
      fecha: D(n),
      hora: "16:00",
      participantes: "Cuadrilla de instalación",
      obs: obs || "Sin observaciones adicionales.",
      nc: k.cli,
      ns: sup,
      nt: dir,
      fc: rubrica(1.3 + k.n),
      fs: rubrica(2.1),
      ft: rubrica(2.9),
    });
  };
  if (ya(23))
    for (const [x, u, z] of [
      ["Rotular el tablero AC con el circuito solar.", d(k.s + 8), ya(24)],
      ["Sellar el paso de cable junto a la cumbrera.", d(k.s + 9), ya(24)],
      ["Entregar el manual de uso impreso.", d(k.s + 7), true],
    ])
      await guardar("observaciones", {
        id: nid("OBS"),
        ...q,
        texto: x,
        origen: "Cliente",
        responsable: "Juan Demo",
        limite: u,
        fecha: D(23),
        estado: z ? "Resuelta" : "Abierta",
        solucion: z ? "Corregido y verificado con la familia." : "",
      });
  if (k.n === 1)
    await guardar("observaciones", {
      id: nid("OBS"),
      ...q,
      texto: "Instalación: una plancha está suelta junto al borde norte.",
      origen: "Instalador",
      informo: "Juan Demo",
      responsable: sup,
      limite: d(2),
      fecha: d(0),
      estado: "Abierta",
      solucion: "",
    });
  if (ya(2) && !k.duda) {
    await acta("INSP", 2);
    await acta("TECHO", 3);
  }
  if (ya(7)) {
    await acta("REC_EQ", 7);
    await acta("REC_MAT", 7);
    await acta("INICIO", 8);
  }
  if (ya(23)) {
    await acta("PRUEBAS", 19);
    await acta("MARCHA", 21);
    await acta("PROV", 23, "Quedan observaciones menores por resolver.");
    await acta("CONF", 23);
    await acta("OBS", 23);
  }
  if (ya(25)) for (const t of ["DEVOL", "INCID", "DANOS", "CAMBIO", "DEF", "CIERRE"]) await acta(t, 25);
  if (ya(25)) await guardar("proyectos", { ...G("proyectos", id), cerrado: { por: S.uid, fecha: D(25) } });
  return id;
}
