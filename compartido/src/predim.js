/**
 * Predimensionador. Parte de una sola referencia (inversor, paneles, techo, factura o inversión) y deduce el resto.
 * Aquí no hay costos ni márgenes: llegan de la base (config/comercial).
 */
import { NUCLEO as N } from "./nucleo.js";

const r2 = x => Math.round(x * 100) / 100,
  v0 = x => x === null || x === undefined || x === "" || !isFinite(x);

const co = x => String(x).replace(".", ","),
  DIAS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
  MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const PERFIL = [1.22, 1.19, 1.13, 0.94, 0.75, 0.66, 0.67, 0.81, 1, 1.16, 1.23, 1.24],
  AMP = [
    [2.08, 15],
    [3.31, 20],
    [5.26, 30],
    [8.36, 40],
    [13.28, 55],
    [21.15, 70],
    [33.62, 95],
    [53.9, 150],
  ],
  SEC = [4, 6, 10, 16, 25, 35, 50],
  BRK = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125],
  FUS = [10, 12, 15, 16, 20, 25, 30, 32],
  RHO = 0.0216;

const inv = (kw, f, mppt, imax, isc) => ({
  m: `Inversor de ${kw} kW`,
  kw,
  f,
  tipo: "On-grid",
  vdc: f === 3 ? 1100 : 600,
  vmin: f === 3 ? 160 : 90,
  vmax: f === 3 ? 950 : 520,
  mppt,
  spm: kw >= 15 || (f === 1 && kw >= 8) ? 2 : 1,
  imax,
  isc,
});

const TEC = {
  panel: {
    m: "Panel de 590 W",
    w: 590,
    voc: 52.4,
    isc: 14.2,
    vmp: 44,
    imp: 13.41,
    largo: 2.384,
    ancho: 1.134,
    kg: 28.5,
    cvoc: -0.27,
    cvmp: -0.35,
    noct: 45,
  },
  inversores: [
    inv(3, 1, 1, 16, 20),
    inv(5, 1, 2, 16, 20),
    inv(6, 1, 2, 16, 20),
    inv(8, 1, 2, 20, 30),
    inv(10, 1, 3, 20, 30),
    inv(10, 3, 2, 16, 20),
    inv(15, 3, 2, 26, 32),
    inv(20, 3, 2, 32, 40),
    inv(30, 3, 3, 32, 40),
    inv(50, 3, 4, 40, 50),
  ],
  hsp: [5.2, 5.1, 4.9, 4.6, 4.2, 4, 4.4, 5, 5.1, 5.4, 5.5, 5.4],
  hsp_ok: false,
  pr: 77,
  tmin: 5,
  tmax: 40,
  auto: 40,
  deg: 0.5,
  alza: 7,
  cob: 90,
  rmin: 0.9,
  rmax: 1.3,
  robj: 1.15,
  retiro: 0.5,
  aprov: 75,
  vida: 25,
  tasas: 60,
  tarifa: {
    min: 15.992,
    inc: 15,
    tr: [
      [120, 0.8831],
      [300, 1.129],
      [500, 1.1884],
      [1000, 1.2443],
      [null, 1.7232],
    ],
  },
  bat_kwh: 5.12,
};

const ORI = { Norte: 1, "Este u oeste": 0.96, Sur: 0.9 },
  SOM = { "Sin sombras": 1, Leves: 0.95, Moderadas: 0.88 };

const param = k => {
  const c = { ...TEC, ...(k || {}) };
  c.panel = { ...TEC.panel, ...((k || {}).panel || {}) };
  const pr = (k || {}).inversores || [];
  c.inversores = [...pr, ...TEC.inversores.filter(g => !pr.some(p => p.kw === g.kw && p.f === g.f && p.tipo === g.tipo))].map(
    i => ({ ...(TEC.inversores.find(g => g.f === i.f && g.kw >= i.kw) || TEC.inversores[TEC.inversores.length - 1]), ...i })
  );
  return c;
};

/* tarifa por tramos y su inversa */
function factura(kwh, t, f = 1) {
  let s = t.min,
    a = t.inc;
  if (kwh > a)
    for (const [l, p] of t.tr) {
      const top = l === null ? kwh : Math.min(kwh, l);
      if (top > a) s += (top - a) * p;
      if (l === null || kwh <= l) break;
      a = l;
    }
  return s * f;
}

function kwhDe(bs, t) {
  let a = 0,
    b = 1e5;
  for (let i = 0; i < 80; i++) {
    const m = (a + b) / 2;
    if (factura(m, t) < bs) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

const ampac = mm => {
  for (let i = 1; i < AMP.length; i++)
    if (mm <= AMP[i][0]) {
      const [x0, y0] = AMP[i - 1],
        [x1, y1] = AMP[i];
      return y0 + ((mm - x0) / (x1 - x0)) * (y1 - y0);
    }
  return 150;
};

/* ---------- consumo ---------- */
function consumo(e, K) {
  let b = v0(e.factura) ? null : Math.max(0, e.factura - (v0(e.tasas) ? K.tasas : e.tasas)),
    k = v0(e.kwh) ? null : +e.kwh,
    cal = 1;
  if (k === null && b === null) return null;
  if (k === null) k = kwhDe(b, K.tarifa);
  else if (b !== null && k > K.tarifa.inc) cal = b / factura(k, K.tarifa);
  const s = PERFIL.reduce((a, x) => a + x, 0) / 12,
    m = v0(e.mes) ? null : +e.mes,
    ref = m === null ? k / s : k / PERFIL[m],
    mes = PERFIL.map(p => ref * p);
  return {
    mes,
    anual: mes.reduce((a, x) => a + x, 0),
    prom: mes.reduce((a, x) => a + x, 0) / 12,
    cal,
    leido: !v0(e.kwh),
    calibrada: cal !== 1,
  };
}

/* ---------- techo ---------- */
function techo(e, K) {
  const p = K.panel,
    L = +e.largo,
    A = +e.ancho,
    r = K.retiro;
  if (L > 0 && A > 0) {
    const f = (a, b) => ({
        col: Math.max(0, Math.floor((L - 2 * r + 0.02) / (a + 0.02))),
        fil: Math.max(0, Math.floor((A - 2 * r + 0.02) / (b + 0.02))),
      }),
      v = f(p.ancho, p.largo),
      h = f(p.largo, p.ancho),
      o = v.col * v.fil >= h.col * h.fil ? { ...v, vert: true } : { ...h, vert: false };
    return { cap: o.col * o.fil, ...o, area: L * A, medido: true };
  }
  if (+e.area > 0)
    return { cap: Math.floor((e.area * K.aprov) / 100 / (p.largo * p.ancho)), area: +e.area, vert: true, medido: false };
  return null;
}

/* ---------- inversor y strings para n paneles ---------- */
function limites(i, K) {
  const p = K.panel,
    tc = K.tmax + (p.noct - 20) * 1.25,
    voc = p.voc * (1 + (p.cvoc / 100) * (K.tmin - 25)),
    vc = p.vmp * (1 + (p.cvmp / 100) * (tc - 25)),
    vf = p.vmp * (1 + (p.cvmp / 100) * (K.tmin - 25));
  return {
    max: Math.min(Math.floor(i.vdc / voc), Math.floor(i.vmax / vf)),
    min: Math.ceil(i.vmin / vc),
    voc,
    vc,
    spm: Math.min(i.spm, Math.max(1, Math.floor(i.isc / p.isc))),
  };
}

function strings(n, i, q, K) {
  const l = limites(i, K),
    tot = i.mppt * l.spm * q;
  let mejor = null;
  for (let np = 1; np <= tot && np <= n; np++) {
    const a = Math.floor(n / np),
      b = Math.ceil(n / np);
    if (a < l.min || b > l.max) continue;
    const des = a !== b;
    if (des && np > i.mppt * q) continue;
    const s = (des ? 1 : 0) + np * 0.01;
    if (!mejor || s < mejor.s)
      mejor = { s, np, ns: Array.from({ length: np }, (_, j) => (j < n - a * np ? b : a)), des, voc: b * l.voc, vmp: a * l.vc };
  }
  return mejor;
}

function elegir(n, fases, e, K) {
  const hib = +e.bateria > 0;
  let m = null;
  for (const i of K.inversores) {
    if (i.f !== fases || (i.tipo === "Híbrido") !== hib) continue;
    if (!v0(e.inv_kw) && Math.abs(i.kw - e.inv_kw) > 0.051) continue;
    if (e.inv_m && i.m !== e.inv_m) continue;
    for (let q = 1; q <= (+e.n_inv || 3); q++) {
      if (+e.n_inv && q !== +e.n_inv) continue;
      const r = (n * K.panel.w) / 1000 / (i.kw * q);
      if (r > K.rmax + 1e-9 || r < 0.35) continue;
      const s = strings(n, i, q, K);
      if (!s) continue;
      const pt =
        Math.abs(r - K.robj) + (r < K.rmin ? 0.3 : 0) + (q - 1) * 0.12 + (s.des ? 0.08 : 0) + (i.usd && !i.ref ? 0 : 0.02);
      if (!m || pt < m.pt) m = { pt, i, q, r, s };
    }
  }
  return m;
}

/* ---------- datos para el cómputo de materiales ---------- */
function disenar(n, e, K, T) {
  const fases = +e.fases || ((n * K.panel.w) / 1000 / K.robj > 10 ? 3 : 1),
    x = elegir(n, fases, e, K);
  if (!x) return null;
  const p = K.panel,
    kwp = (n * p.w) / 1000,
    kw = x.i.kw * x.q,
    v = fases === 3 ? 380 : 220,
    iac = (x.i.kw * 1000) / (fases === 3 ? Math.sqrt(3) * v : v),
    brk = BRK.find(b => b >= 1.25 * iac) || 125;
  const ddc = v0(e.d_dc) ? 15 : +e.d_dc,
    dac = v0(e.d_ac) ? 10 : +e.d_ac,
    ns = Math.min(...x.s.ns);
  let sa = SEC[SEC.length - 1],
    ca = 0;
  for (const s of SEC) {
    ca = (((fases === 3 ? Math.sqrt(3) : 2) * dac * iac * RHO) / s / v) * 100;
    if (ampac(s) * 0.87 >= brk && ca <= 1.5) {
      sa = s;
      break;
    }
  }
  let sd = 10,
    cd = 0;
  for (const s of [4, 6, 10]) {
    cd = ((2 * ddc * p.imp * RHO) / s / (ns * p.vmp)) * 100;
    if (cd <= 1.5) {
      sd = s;
      break;
    }
  }
  const col = T && T.col ? T.col : 8,
    filas = Math.max(1, +e.filas || Math.ceil(n / Math.max(1, col))),
    vert = !T || T.vert !== false,
    cua = n <= 8 ? 2 : n <= 20 ? 3 : 4,
    bat = +e.bateria > 0 ? Math.ceil(e.bateria / K.bat_kwh - 0.02) : 0,
    uc = [600, 800, 1000, 1200, 1500].find(u => u >= 1.2 * x.s.voc) || 1500,
    fu = FUS.find(f => f >= 1.5 * p.isc) || 32;
  const vars = {
    n_pan: n,
    pan_w: p.w,
    pan_riel: vert ? p.ancho : p.largo,
    filas,
    n_str: x.s.np,
    vmp: p.vmp,
    imp: p.imp,
    isc: p.isc,
    n_inv: x.q,
    kw_inv: x.i.kw,
    n_micro: 0,
    n_opt: 0,
    n_bat: bat,
    kwh_bat: bat ? K.bat_kwh : 0,
    fases,
    v_red: v,
    d_dc: ddc,
    d_ac: dac,
    d_pt: v0(e.d_pt) ? 6 : +e.d_pt,
    sec_dc: sd,
    sec_ac: sa,
    int_ac: brk,
    sep_apoyo: v0(e.sep) ? 1.2 : +e.sep,
    barra: 2.5,
    torn_sop: e.correa === "Madera" ? 1 : 2,
    correa: e.correa === "Madera" ? 2 : 1,
    pe_mod: 1,
    n_jab: 1,
    cuadrilla: cua,
    dias: Math.max(2, Math.ceil(n / 4)),
  };
  const spec = {
    "EQ-01": `${p.m}; ${co(p.largo)} x ${co(p.ancho)} m`,
    "EQ-02": `${x.i.m}, ${fases === 3 ? "trifásico 380 V" : "monofásico 220 V"}`,
    "EQ-03": `${x.i.m}, ${fases === 3 ? "trifásico 380 V" : "monofásico 220 V"}`,
    "EQ-05": `${co(K.bat_kwh)} kWh por unidad`,
    "DC-01": `H1Z2Z2-K 1,5 kV DC, ${sd} mm²`,
    "DC-02": `H1Z2Z2-K 1,5 kV DC, ${sd} mm²`,
    "PR-01": `gPV ${fu} A, 1000 V DC`,
    "PR-03": `${uc >= 1000 ? 1000 : 600} V DC, ${p.isc * 1.25 > 20 ? 25 : 20} A o superior`,
    "PR-04": `Ucpv ${uc} V o superior`,
    "PR-05": `${brk} A, ${fases === 3 ? "4P" : "2P"}, curva C`,
    "PR-06": `${[25, 40, 63, 80, 100, 125].find(a => a >= brk)} A, 30 mA, ${fases === 3 ? "4P" : "2P"}, tipo según el inversor`,
    "PR-07": `${fases === 3 ? "Trifásico" : "Monofásico"}, tipo 2`,
    "AC-01": `Cobre, ${sa} mm²`,
    "AC-02": `Cobre, ${sa} mm²`,
    "PT-01": `Verde-amarillo, ${Math.min(sa, 16)} mm²`,
    "PT-02": `Cobre, ${Math.max(10, Math.min(sa, 16))} mm²`,
    "AC-07": sa > 6 ? `De ${sa} mm² en AC; de 6 mm² en DC` : "",
    "AC-09": sa > 6 ? `De ${sa} mm² en AC; de 6 mm² en DC` : "",
    "AC-10": sa > 6 ? `De ${sa} mm² en AC; de 6 mm² en DC` : "",
  };
  return {
    n,
    kwp: r2(kwp),
    kw,
    fases,
    inv: x.i,
    q: x.q,
    ratio: r2(x.r),
    str: x.s,
    iac: r2(iac),
    brk,
    sa,
    sd,
    ca: r2(ca),
    cd: r2(cd),
    filas,
    vert,
    vars,
    spec,
    bat,
    m2: r2(n * p.largo * p.ancho),
    m2t: Math.ceil((n * p.largo * p.ancho) / (K.aprov / 100)),
    kg: Math.round(n * (p.kg + 3)),
  };
}

/* ---------- energía y ahorro (balance neto, crédito acumulado) ---------- */
function energia(d, c, e, K) {
  const f = (ORI[e.orienta] || 1) * (SOM[e.sombra] || 1),
    gen = K.hsp.map((h, i) => ((d.kwp * h * DIAS[i] * K.pr) / 100) * f),
    anual = gen.reduce((a, x) => a + x, 0),
    o = { gen, anual, esp: anual / d.kwp };
  if (!c) return o;
  let cr = 0;
  o.antes = [];
  o.desp = [];
  o.neto = [];
  for (let i = 0; i < 12; i++) {
    let x = c.mes[i] - gen[i] - cr;
    if (x < 0) {
      cr = -x;
      x = 0;
    } else cr = 0;
    o.antes.push(factura(c.mes[i], K.tarifa, c.cal));
    o.desp.push(factura(x, K.tarifa, c.cal));
    o.neto.push(x);
  }
  o.credito = cr;
  o.cob = anual / c.anual;
  o.ahorro = o.antes.reduce((a, x) => a + x, 0) - o.desp.reduce((a, x) => a + x, 0);
  return o;
}

/* ---------- costo por partidas y precio ---------- */
const PART = {
  est: ["Estructura", ["ES"]],
  tab: ["Tableros y protecciones", ["PR", "AC"]],
  cab: ["Conductores y canalizaciones", ["DC", "CA"]],
  pt: ["Puesta a tierra", ["PT"]],
  var: ["Señalización y consumibles", ["CO"]],
};

const grupo = l =>
  ["AC-01", "AC-02", "AC-08"].includes(l.cod) ? "cab" : Object.keys(PART).find(k => PART[k][1].includes(l.cat));

function lineas(d, cat) {
  return N.computo(
    cat,
    N.fuentes(d.vars),
    d.bat ? {} : { "EQ-08": { excluido: true, sustento: "Sólo si el inversor lo exige" } },
    {},
    0
  )
    .filter(l => l.req > 0)
    .map(l => ({ ...l, spec: d.spec[l.cod] || l.spec }));
}

function precio(d, ls, K) {
  if (!K.tc || !K.part) return null;
  const P = K.part,
    y = (k, x) => (P[k] || [0, 0])[0] + (P[k] || [0, 0])[1] * x,
    o = [],
    fuera = d.n < 4 || d.n > 14 || d.fases === 3,
    add = (k, n, tipo, usd, err, src) => o.push({ k, n, tipo, usd: r2(usd), err, src }),
    eq = c => ls.find(l => l.cod === c && l.precio > 0);
  const pp = eq("EQ-01");
  add(
    "pan",
    `${d.n} paneles de ${K.panel.w} W`,
    "producto",
    pp ? pp.sub / K.tc : d.n * K.usd_panel,
    5,
    pp ? "Catálogo" : "Lista del proveedor"
  );
  const pi = eq(d.bat ? "EQ-03" : "EQ-02"),
    ref = !pi && (!d.inv.usd || d.inv.ref);
  add(
    "inv",
    `${d.q} × ${d.inv.m}`,
    "producto",
    pi ? pi.sub / K.tc : d.q * (d.inv.usd || d.inv.kw * K.usd_kw),
    ref ? 20 : 5,
    pi ? "Catálogo" : ref ? "Referencia por cotizar" : "Lista del proveedor"
  );
  if (d.bat) {
    const b = eq("EQ-05");
    add(
      "bat",
      `${d.bat} batería${d.bat > 1 ? "s" : ""} de ${K.bat_kwh} kWh`,
      "producto",
      b ? b.sub / K.tc : d.bat * K.usd_bat,
      5,
      b ? "Catálogo" : "Lista del proveedor"
    );
  }
  const est = {
    est: y("est", d.n),
    tab: y("dc", d.str.np) + y("ac", d.brk) * (d.fases === 3 ? 1.8 : 1),
    cab: y("cab", d.n),
    pt: y("pt", 0),
    var: y("var", 0),
  };
  for (const k in PART) {
    const g = ls.filter(l => grupo(l) === k),
      ok = g.length && g.every(l => l.precio > 0);
    add(
      k,
      PART[k][0],
      "producto",
      ok ? g.reduce((a, l) => a + l.sub, 0) / K.tc : est[k],
      ok ? 5 : fuera ? 30 : 20,
      ok ? "Catálogo" : "Estimación por partida"
    );
  }
  add("inst", "Instalación y puesta en marcha", "servicio", y("inst", d.n), fuera ? 25 : 15, "Estimación por partida");
  add("ing", "Ingeniería y trámite ante la distribuidora", "servicio", y("ing", 0), 5, "Tarifa propia");
  add("tra", "Transporte y logística", "servicio", y("tra", d.n), 25, "Estimación por partida");
  const s = t => o.filter(p => p.tipo === t).reduce((a, p) => a + p.usd, 0),
    pr = s("producto"),
    sv = s("servicio"),
    cd = pr + sv,
    im = (cd * K.imp) / 100,
    rec = (pr * K.com) / 100 + (sv * K.mar) / 100,
    sf = cd + im + rec + (im * rec) / cd,
    band = o.reduce((a, p) => a + p.usd * p.err, 0) / cd,
    sb = Math.round((sf * K.tc) / 100) * 100;
  return {
    part: o,
    prod: r2(pr),
    serv: r2(sv),
    cd: r2(cd),
    im: r2(im),
    com: r2((pr * K.com) / 100),
    mar: r2((sv * K.mar) / 100),
    rim: r2((im * rec) / cd),
    sf: r2(sf),
    sf_bs: sb,
    cf_bs: r2(sb / (1 - K.tax / 100)),
    band: Math.round(band),
    usd_wp: r2(sf / (d.kwp * 1000)),
    fuera,
  };
}

const retorno = (p, a, K) => {
  if (!(a > 0)) return null;
  const q = (1 + K.alza / 100) * (1 - K.deg / 100);
  return Math.abs(q - 1) < 1e-9 ? p / a : Math.log(1 + (p * (q - 1)) / a) / Math.log(q);
};

const acumulado = (a, K) => {
  const q = (1 + K.alza / 100) * (1 - K.deg / 100);
  return Math.abs(q - 1) < 1e-9 ? a * K.vida : (a * (q ** K.vida - 1)) / (q - 1);
};

/* ---------- cálculo completo ----------
     e.base: inversor | paneles | techo | factura | inversion. Los demás datos afinan o limitan el resultado. */
function estimar(e, k, cat) {
  const K = param(k),
    c = consumo(e, K),
    T = techo(e, K),
    av = [],
    W = K.panel.w / 1000,
    f = n => disenar(n, e, K, T),
    falta = m => ({ falta: m });
  let n = 0,
    tope = T ? T.cap : 200;
  if (T && !T.cap) return falta("En ese techo no entra ningún panel. Revise las medidas.");
  const val = (n, dir) => {
    for (let j = 0; j < 12; j++)
      for (const s of dir === "abajo" ? [-j] : dir === "arriba" ? [j] : [j, -j]) {
        const m = n + s;
        if (m > 0 && m <= tope && f(m)) return m;
      }
    return 0;
  };
  const cuesta = n => {
    const d = f(n);
    if (!d) return null;
    const p = precio(d, lineas(d, cat), K);
    return p && (e.con_factura ? p.cf_bs : p.sf_bs);
  };
  if (e.base === "inversor") {
    if (!(e.inv_kw > 0)) return falta("Escriba la potencia del inversor.");
    const q = +e.n_inv || 1;
    e = { ...e, n_inv: q };
    if (
      !K.inversores.some(
        i => Math.abs(i.kw - e.inv_kw) < 0.051 && (!e.fases || i.f === +e.fases) && (i.tipo === "Híbrido") === +e.bateria > 0
      )
    ) {
      const fa = +e.fases || (e.inv_kw > 10 ? 3 : 1),
        g = TEC.inversores
          .filter(i => i.f === fa)
          .reduce((a, b) => (Math.abs(b.kw - e.inv_kw) < Math.abs(a.kw - e.inv_kw) ? b : a));
      K.inversores.push({
        ...g,
        m: `Inversor de ${String(e.inv_kw).replace(".", ",")} kW`,
        kw: +e.inv_kw,
        tipo: +e.bateria > 0 ? "Híbrido" : "On-grid",
        usd: null,
      });
      av.push("Ese inversor no está en su lista: se usaron límites eléctricos típicos. Confirme con la ficha.");
    }
    if (!e.fases)
      e = {
        ...e,
        fases:
          (K.inversores.find(i => Math.abs(i.kw - e.inv_kw) < 0.051 && (i.tipo === "Híbrido") === +e.bateria > 0) || {}).f || 1,
      };
    const o = Math.min(tope, Math.round((e.inv_kw * q * K.robj) / W));
    n = [o, o + 1, o - 1, o + 2, o - 2].find(m => m > 0 && m <= tope && (z => z && !z.str.des)(f(m))) || val(o);
    if (o < Math.round((e.inv_kw * q * K.robj) / W)) av.push(`El techo limita el sistema a ${T.cap} paneles.`);
  } else if (e.base === "paneles") {
    if (!(e.n > 0)) return falta("Escriba la cantidad de paneles.");
    n = Math.round(e.n);
    if (T && n > T.cap) av.push(`En el techo entran ${T.cap} paneles y usted pidió ${n}.`);
    tope = 400;
    const m = val(n);
    if (m && m !== n) av.push(`Con ${n} paneles no hay una conexión válida con los inversores disponibles. Se calculó con ${m}.`);
    n = m;
  } else if (e.base === "techo") {
    if (!T) return falta("Escriba la superficie o las medidas del techo.");
    n = val(T.cap, "abajo");
    if (c) {
      const u = Math.ceil((c.anual * 1.05) / (energia({ kwp: 1 }, null, e, K).anual * W));
      if (n > u)
        av.push(
          `El techo admite ${n} paneles, pero el consumo se cubre con ${u}. El excedente queda como crédito, no se paga en dinero.`
        );
    }
  } else if (e.base === "factura") {
    if (!c) return falta("Escriba el importe o el consumo de la factura.");
    const y = energia({ kwp: 1 }, null, e, K).anual,
      o = Math.max(1, Math.round((((v0(e.cob) ? K.cob : e.cob) / 100) * c.anual) / (y * W)));
    if (T && o > T.cap) av.push(`Para esa factura harían falta ${o} paneles y en el techo entran ${T.cap}.`);
    n = val(Math.min(o, tope));
  } else if (e.base === "inversion") {
    if (!(e.monto > 0)) return falta("Escriba el monto de inversión.");
    if (!K.tc) return falta("Faltan los parámetros comerciales. Los carga la oficina en Cotizador.");
    for (let m = 1; m <= Math.min(tope, 120); m++) {
      const p = cuesta(m);
      if (p === null) continue;
      if (p <= e.monto) n = m;
      else if (n) break;
      else if (p > e.monto * 3) break;
    }
    if (!n) {
      let min = null;
      for (let m = 1; m <= 12; m++) {
        const p = cuesta(m);
        if (p !== null && (min === null || p < min)) min = p;
      }
      return falta(
        min
          ? `Con ese monto no alcanza. El sistema más pequeño cuesta cerca de ${Math.round(min)} Bs.`
          : "No hay una configuración válida."
      );
    }
  } else return falta("Elija desde qué dato quiere empezar.");
  if (!n) return falta("No encontramos una combinación válida de paneles e inversor. Revise fases, inversor o cantidad.");
  const d = f(n);
  if (!d) return falta("No encontramos una combinación válida de paneles e inversor.");
  const g = energia(d, c, e, K),
    ls = lineas(d, cat),
    p = precio(d, ls, K);
  if (!v0(e.monto) && e.base !== "inversion" && p && (e.con_factura ? p.cf_bs : p.sf_bs) > e.monto)
    av.push("Este sistema supera la inversión disponible.");
  if (d.ratio < K.rmin)
    av.push(`El inversor queda grande para estos paneles (relación ${co(d.ratio)}). Sirve si piensa ampliar.`);
  if (d.str.des) av.push("Los strings quedan desiguales: cada uno debe ir a un MPPT distinto.");
  if (d.bat) av.push("Un inversor híbrido no puede inyectar a la red sin certificado anti-isla.");
  if (d.fases === 1 && d.kw > 10)
    av.push("Más de 10 kW en monofásico: consulte con la distribuidora o use suministro trifásico.");
  if (d.kw > 50) av.push("Más de 50 kW no se conecta en baja tensión: requiere un proyecto en media tensión.");
  if (d.ca > 1.5) av.push("El recorrido AC es largo: revise la sección del cable.");
  if (p && p.fuera)
    av.push("El costo se calibró con obras monofásicas de 4 a 12 paneles. Fuera de ese rango el margen de error es mayor.");
  if (g.cob > 1.1)
    av.push(
      `La generación supera el consumo en ${Math.round((g.cob - 1) * 100)} %. El excedente queda como crédito, no se paga en dinero.`
    );
  const mej = [];
  if (!T) mej.push("Medidas del techo");
  else if (!T.medido) mej.push("Largo y ancho del techo, en lugar de la superficie");
  if (!c) mej.push("Factura de luz");
  else {
    if (!c.leido) mej.push("Consumo en kWh que figura en la factura");
    if (v0(e.mes) && e.mes !== 0) mej.push("Mes de la factura");
  }
  if (v0(e.d_dc) || v0(e.d_ac)) mej.push("Recorridos de cable medidos");
  if (v0(e.sep)) mej.push("Separación entre correas");
  if (!e.sombra) mej.push("Sombras observadas");
  if (!e.correa) mej.push("Material de la correa");
  if (!e.fases || e.fases_sup) mej.push("Suministro monofásico o trifásico");
  const bg = (K.hsp_ok ? 6 : 10) + (e.sombra ? 0 : 5) + (e.orienta ? 0 : 2),
    nivel = mej.length <= 1 && p && p.band <= 12 ? "Alta" : mej.length <= 4 ? "Media" : "Inicial";
  return {
    e,
    d,
    c,
    T,
    g,
    ls,
    p,
    av,
    mej,
    bg,
    nivel,
    ret: p && g.ahorro ? retorno(p.sf_bs, g.ahorro, K) : null,
    ret_cf: p && g.ahorro ? retorno(p.cf_bs, g.ahorro, K) : null,
    acum: g.ahorro ? acumulado(g.ahorro, K) : null,
    K,
    categoria: d.kw <= 10 ? "Nanogeneración distribuida" : d.kw <= 50 ? "Microgeneración distribuida" : "Fuera de baja tensión",
  };
}

export const PREDIM = { estimar, param, factura, kwhDe, retorno, acumulado, TEC, ORI, SOM, MESES, grupo, PART };
