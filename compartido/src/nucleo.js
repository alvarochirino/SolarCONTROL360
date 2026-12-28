/**
 * Motor de cálculo y reglas de obra: cómputo, presupuesto, hitos, seguridad y estados.
 * Sin dependencias de la página ni de la base: lo usan la interfaz, el servidor y las pruebas.
 */
import { DATOS as T } from "./datos.js";

const r2 = x => Math.round((Number(x) || 0) * 100) / 100;

const vacio = x => x === undefined || x === null || x === "" || (typeof x === "number" && !isFinite(x));

const hoy = () => {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};

/* ---------- fórmulas: evaluador propio (nunca eval), con funciones en español ---------- */
const FN = {
  techo: a => Math.ceil(a - 1e-9),
  piso: a => Math.floor(a + 1e-9),
  redondeo: a => Math.round(a),
  max: (...a) => Math.max(...a),
  min: (...a) => Math.min(...a),
  si: (c, a, b) => (c ? a : b),
};

function evaluar(txt, vars) {
  const tk = String(txt).match(/\d+(?:\.\d+)?|[a-z_][a-z_0-9]*|>=|<=|<>|[-+*/(),<>=]|\S/gi) || [];
  let i = 0;
  const err = m => {
    throw new Error(m);
  };
  const cmp = () => {
    let a = suma();
    while ([">", "<", ">=", "<=", "=", "<>"].includes(tk[i])) {
      const o = tk[i++],
        b = suma();
      a = +{ ">": a > b, "<": a < b, ">=": a >= b, "<=": a <= b, "=": a === b, "<>": a !== b }[o];
    }
    return a;
  };
  const suma = () => {
    let a = prod();
    while (tk[i] === "+" || tk[i] === "-") {
      const o = tk[i++],
        b = prod();
      a = o === "+" ? a + b : a - b;
    }
    return a;
  };
  const prod = () => {
    let a = uno();
    while (tk[i] === "*" || tk[i] === "/") {
      const o = tk[i++],
        b = uno();
      if (o === "/" && b === 0) err("división entre cero");
      a = o === "*" ? a * b : a / b;
    }
    return a;
  };
  const uno = () => {
    const t = tk[i++];
    if (t === undefined) err("fórmula incompleta");
    if (t === "-") return -uno();
    if (t === "(") {
      const v = cmp();
      if (tk[i++] !== ")") err("falta un paréntesis");
      return v;
    }
    if (/^\d/.test(t)) return Number(t);
    if (tk[i] === "(" && Object.prototype.hasOwnProperty.call(FN, t)) {
      i++;
      const a = [cmp()];
      while (tk[i] === ",") {
        i++;
        a.push(cmp());
      }
      if (tk[i++] !== ")") err("falta un paréntesis");
      return FN[t](...a);
    }
    if (/^[a-z_]/i.test(t)) {
      if (!Object.prototype.hasOwnProperty.call(vars, t)) err("variable desconocida: " + t);
      if (vacio(vars[t])) {
        const de = T.DERIV.find(x => x[0] === t);
        if (de) evaluar(de[2], vars);
        err("falta el dato: " + ((T.VARS.find(x => x[0] === t) || [])[1] || t));
      }
      return Number(vars[t]);
    }
    err("símbolo no válido: " + t);
  };
  const v = cmp();
  if (i < tk.length) err("sobra: " + tk[i]);
  if (!isFinite(v)) err("resultado no numérico");
  return v;
}

function completar(v) {
  const o = { ...v };
  for (const [k, , f] of T.DERIV) {
    try {
      o[k] = evaluar(f, o);
    } catch {
      o[k] = null;
    }
  }
  return o;
}

const sustituir = (f, v) => String(f).replace(/[a-z_][a-z_0-9]*/gi, k => (FN[k] ? k : vacio(v[k]) ? k : String(r2(v[k]))));

/* ---------- tres fuentes ---------- */
// Inspección y diseño heredan del proyecto lo que no se midió; se marca de dónde sale cada dato.
function fuentes(pro = {}, ins = {}, dis = {}) {
  const P = {},
    I = {},
    D = {},
    origen = {},
    dif = [];
  for (const [k, et, u, , , hab] of T.VARS) {
    P[k] = vacio(pro[k]) ? null : Number(pro[k]);
    const im = vacio(ins[k]) ? null : Number(ins[k]),
      dd = vacio(dis[k]) ? null : Number(dis[k]);
    I[k] = im ?? P[k];
    D[k] = dd ?? I[k];
    const sup = D[k] === null && hab !== undefined;
    if (sup) D[k] = hab;
    if (hab !== undefined) {
      P[k] ??= hab;
      I[k] ??= hab;
    }
    origen[k] =
      dd !== null
        ? "Diseño"
        : im !== null
          ? "Inspección"
          : sup
            ? "Valor habitual, por confirmar"
            : P[k] !== null
              ? "Proyecto"
              : "Falta";
    if (im !== null && P[k] !== null && Math.abs(im - P[k]) > 1e-9)
      dif.push({ k, et, u, p: P[k], i: im, d: D[k], var: P[k] ? (im - P[k]) / P[k] : null });
  }
  return {
    P: completar(P),
    I: completar(I),
    D: completar(D),
    origen,
    dif,
    faltan: T.VARS.filter(([k]) => D[k] === null).map(v => v[0]),
  };
}

const NEUTRO = { m: 1 };

function cantidad(f, v) {
  try {
    const x = Math.max(0, evaluar(f, v));
    return { q: r2(x) };
  } catch (e) {
    return { q: null, error: e.message };
  }
}

const conDesp = (q, d, u) => {
  const x = q * (1 + (Number(d) || 0) / 100);
  return NEUTRO[u] ? Math.ceil(x * 10 - 1e-6) / 10 : Math.ceil(x - 1e-6);
};

/* Cómputo: catálogo × fuentes. ajustes[cod] = {cant, sustento, desp, precio, proveedor, obs, excluido} */
function computo(catalogo, F, ajustes = {}, stock = {}, reserva = 0) {
  return catalogo.map(m => {
    const a = ajustes[m.cod] || {},
      L = {
        cod: m.cod,
        cat: m.cat,
        desc: m.desc,
        u: m.u,
        marca: a.marca || m.marca || "",
        modelo: a.modelo || m.modelo || "",
        spec: m.spec || "",
        formula: m.formula || "",
        proveedor: a.proveedor || m.proveedor || "",
        obs: a.obs || "",
      };
    L.desp = vacio(a.desp) ? Number(m.desp) || 0 : Number(a.desp);
    const herr = m.cat === "HE" || m.cat === "SE",
      serv = m.cat === "MO";
    L.desp += herr || serv || m.cat === "EQ" ? 0 : Number(reserva) || 0;
    if (m.formula) {
      const p = cantidad(m.formula, F.P),
        i = cantidad(m.formula, F.I),
        d = cantidad(m.formula, F.D);
      L.qP = p.q;
      L.qI = i.q;
      L.base = d.q;
      L.error = d.error || "";
      L.sustento = d.q === null ? "" : `${m.formula} = ${sustituir(m.formula, F.D)} = ${d.q}`;
    } else {
      L.qP = null;
      L.qI = null;
      L.base = null;
      L.sustento = "";
    }
    if (!vacio(a.cant)) {
      L.base = Number(a.cant);
      L.manual = true;
      L.sustento = a.sustento || "";
      L.error = "";
    }
    if (a.excluido) {
      L.base = 0;
      L.manual = true;
      L.sustento = a.sustento || "";
    }
    L.req = L.base === null ? 0 : conDesp(L.base, L.manual ? 0 : L.desp, m.u);
    L.sinSustento = (L.manual && !String(L.sustento).trim()) || !!L.error;
    L.disp = serv ? 0 : Math.max(0, Number(stock[m.cod]) || 0);
    L.usaStock = Math.min(L.disp, L.req);
    L.falta = r2(L.req - L.usaStock);
    L.precio = vacio(a.precio) ? (vacio(m.precio) ? null : Number(m.precio)) : Number(a.precio);
    L.sub = r2(L.req * (L.precio || 0));
    L.compra = r2(L.falta * (L.precio || 0));
    L.sinPrecio = L.req > 0 && L.precio === null && !herr;
    return L;
  });
}

function presupuesto(lineas, { impuesto = 0, contingencia = 0 } = {}) {
  const porCat = {};
  for (const [k, n] of T.CATEGORIAS) porCat[k] = { nombre: n, items: 0, sub: 0 };
  for (const l of lineas)
    if (l.req > 0) {
      if (!porCat[l.cat]) porCat[l.cat] = { nombre: l.cat, items: 0, sub: 0 };
      porCat[l.cat].items++;
      porCat[l.cat].sub = r2(porCat[l.cat].sub + l.sub);
    }
  const sub = r2(Object.values(porCat).reduce((a, c) => a + c.sub, 0)),
    imp = r2((sub * impuesto) / 100),
    total = r2(sub + imp),
    cont = r2((total * contingencia) / 100);
  return {
    porCat,
    sub,
    imp,
    total,
    cont,
    final: r2(total + cont),
    sinPrecio: lineas.filter(l => l.sinPrecio).length,
    sinSustento: lineas.filter(l => l.sinSustento && (l.req > 0 || l.error)).length,
  };
}

/* Comprobaciones preliminares del diseño: orientan la revisión, no aprueban */
function verificar(v, lim) {
  const o = [],
    rho = 0.0216,
    add = (n, x, u, ok, crit) => o.push({ n, x: x === null ? null : r2(x), u, ok, crit });
  const n = (...k) => k.every(x => !vacio(v[x]) && Number(v[x]) > 0);
  if (n("n_pan", "pan_w", "kw_inv", "n_inv")) {
    const r = (v.n_pan * v.pan_w) / 1000 / (v.kw_inv * v.n_inv);
    add("Relación DC/AC", r, "", r <= lim.dcac, "≤ " + lim.dcac);
  }
  if (n("n_pan", "n_str", "vmp", "imp", "d_dc", "sec_dc")) {
    const ns = v.n_pan / v.n_str,
      x = ((2 * v.d_dc * v.imp * rho) / v.sec_dc / (ns * v.vmp)) * 100;
    add("Caída de tensión DC", x, "%", x <= lim.cdc, "≤ " + lim.cdc + " %");
    if (ns % 1) add("Paneles por string", ns, "", false, "Debe ser un número entero o strings definidos por separado");
  }
  if (n("kw_inv", "n_inv", "v_red", "fases")) {
    const i = (v.kw_inv * 1000) / (v.fases === 3 ? Math.sqrt(3) * v.v_red : v.v_red);
    add("Corriente AC por inversor", i, "A", true, "Informativa");
    if (n("int_ac")) add("Interruptor AC / corriente", v.int_ac / i, "×", v.int_ac / i >= 1.25, "≥ 1,25");
    if (n("d_ac", "sec_ac")) {
      const x = (((v.fases === 3 ? Math.sqrt(3) : 2) * v.d_ac * i * rho) / v.sec_ac / v.v_red) * 100;
      add("Caída de tensión AC", x, "%", x <= lim.cac, "≤ " + lim.cac + " %");
    }
  }
  return o;
}

/* ---------- techo ---------- */
function dudasTecho(t = {}) {
  const d = [];
  for (const [k, n] of [
    ["correas", "Correas"],
    ["vigas", "Vigas"],
  ]) {
    if (t[k] === "Malo") d.push(n + " en mal estado");
    if (t[k] === "No verificado" || !t[k]) d.push(n + " sin verificar");
  }
  for (const [k, n] of [
    ["corrosion", "Corrosión"],
    ["fisuras", "Fisuras"],
    ["deformaciones", "Deformaciones"],
    ["filtraciones", "Filtraciones"],
  ])
    if (["Moderada", "Severa"].includes(t[k])) d.push(`${n} ${t[k].toLowerCase()}`);
    else if (!t[k]) d.push(n + " sin registrar");
  if (t.capacidad !== "Documentada") d.push("Capacidad estructural pendiente de verificar");
  if (t.refuerzo === "Sí") d.push("Necesita refuerzo estructural");
  if (t.desprendimiento === "Alto") d.push("Riesgo alto de desprendimiento");
  return d;
}

const techoHabilita = t => !!t && ["APTO", "APTO_OBS"].includes(t.dictamen) && (dudasTecho(t).length === 0 || !!t.validacion);

/* ---------- seguridad ---------- */
function evaluarCheck(c, ambitos) {
  const falla = [],
    pend = [];
  for (const [k, n, a, crit] of T.CHECK) {
    if (a !== "G" && !ambitos.includes(a)) continue;
    const v = (c || {})[k];
    if (v === "SI" || (v === "NA" && !crit)) continue;
    if (v === "NO") falla.push({ n, crit });
    else pend.push({ n, crit });
  }
  return { falla, pend, apto: !pend.length && !falla.some(f => f.crit) };
}

const permiso = (segs, dia, riesgo) =>
  segs.find(s => s.fecha === dia && s.autorizado && [...riesgo].every(r => (s.ambitos || []).includes(r)));

/* ---------- pruebas ---------- */
function resultado(p) {
  const T0 = T.PRUEBAS.find(x => x.k === p.tipo) || { cmp: "conforme" };
  if (T0.cmp === "conforme") return p.conforme === "Sí" ? "CUMPLE" : p.conforme === "No" ? "NO CUMPLE" : "PENDIENTE";
  if (vacio(p.medido)) return "PENDIENTE";
  const m = Number(p.medido);
  if (vacio(p.fuente) || (T0.cmp !== "max" && vacio(p.min)) || (T0.cmp !== "min" && vacio(p.max))) return "SIN LÍMITE";
  return (T0.cmp === "max" || m >= Number(p.min)) && (T0.cmp === "min" || m <= Number(p.max)) ? "CUMPLE" : "NO CUMPLE";
}

function pruebasPendientes(pruebas, bateria) {
  return T.PRUEBAS.filter(t => t.obl || (t.cond === "bateria" && bateria))
    .filter(t => {
      const l = pruebas
        .filter(p => p.tipo === t.k)
        .sort((a, b) => String(a.fecha + a.creadoEn).localeCompare(b.fecha + b.creadoEn));
      if (!l.length) return true;
      const ult = {};
      l.forEach(p => (ult[p.circuito || "-"] = p));
      return Object.values(ult).some(p => resultado(p) !== "CUMPLE");
    })
    .map(t => t.nombre);
}

/* ---------- hitos y compuertas ---------- */
const aplica = (h, p) => h.n !== 14 || Number(p.bateria_kwh) > 0;

// x: {p, hitos:Map n→doc, fotos:[], ext, insp, comp, compras:[], segs:[], lotos:[], pruebas:[], obs:[], cambios:[], actas:[], dia}
function bloqueosInicio(n, x) {
  const h = T.HITOS[n - 1],
    b = [];
  if (!aplica(h, x.p)) return ["Este proyecto no tiene baterías"];
  for (const d of h.dep)
    if (aplica(T.HITOS[d - 1], x.p) && (x.hitos.get(d) || {}).estado !== "VALIDADO")
      b.push(`Falta validar el hito ${d}: ${T.HITOS[d - 1].nombre}`);
  if (h.riesgo.includes("A") && !techoHabilita((x.insp || {}).techo)) b.push("El techo no está habilitado para trabajar");
  if (h.riesgo && !permiso(x.segs, x.dia, h.riesgo))
    b.push(
      `Falta la autorización de seguridad de hoy para trabajo ${h.riesgo === "AE" ? "en altura y eléctrico" : h.riesgo === "A" ? "en altura" : "eléctrico"}`
    );
  if ([19, 21].includes(n) || n === 17) {
    const c = x.cambios.filter(c => c.afecta === "Sí" && !c.rechazado && !(c.aprobTec && (c.reg !== "Sí" || c.aprobReg)));
    if (c.length) b.push(`Hay ${c.length} orden(es) de cambio que afectan el diseño sin aprobar`);
  }
  if (n === 21 && x.p.tipo !== "Off-grid" && !x.p.autoriza_cre) b.push("Falta la autorización de conexión de la distribuidora");
  return b;
}

function bloqueosCierre(n, x) {
  const h = T.HITOS[n - 1],
    b = bloqueosInicio(n, { ...x, segs: [{ fecha: x.dia, autorizado: 1, ambitos: ["A", "E"] }] });
  for (const c of h.fotos)
    if (!x.fotos.some(f => f.cat === c && !f.anulada)) b.push(`Falta fotografía: ${(T.FOTOS.find(f => f[0] === c) || [])[1]}`);
  const insp = x.insp || {},
    comp = x.comp || {};
  if (n === 1) {
    if (!(x.ext || {}).validado) b.push("Los datos del PDF de la CRE no están validados por un profesional");
  }
  if (n === 2 && !insp.general) b.push("Falta la inspección general");
  if (n === 3) {
    if (!(insp.techo || {}).dictamen) b.push("Falta el dictamen del techo");
    else if (!techoHabilita(insp.techo)) b.push("El dictamen no habilita la instalación o falta la validación estructural");
  }
  if (n === 4 && !comp.diseno) b.push("El director técnico no aprobó el diseño definitivo");
  if (n === 5 && !comp.aprobado) b.push("El cómputo no está aprobado");
  if (n === 6) {
    if (!x.compras.length && !comp.sinCompras) b.push("No hay solicitudes de compra");
    const p = x.compras.filter(c => !c.rechazada && c.paso < 5).length;
    if (p) b.push(`${p} solicitud(es) sin orden de compra`);
  }
  if (n === 7) {
    const p = x.compras.filter(c => !c.rechazada && c.paso < 7).length;
    if (p) b.push(`${p} compra(s) sin recepción completa`);
  }
  if (n === 8 && !x.segs.some(s => s.autorizado)) b.push("Falta al menos un checklist de seguridad autorizado");
  if (h.riesgo.includes("E") && n !== 10 && !x.lotos.some(l => l.hito === n))
    b.push("Falta el registro de seguridad eléctrica (LOTO) de este hito");
  if (n === 18 || n === 19) {
    const mec = ["Inspección de estructuras", "Verificación de fijaciones", "Torque de conexiones"],
      p = pruebasPendientes(x.pruebas, Number(x.p.bateria_kwh) > 0).filter(t =>
        n === 19
          ? !["Prueba funcional del inversor", "Comunicación y monitoreo", "Prueba de baterías"].includes(t)
          : mec.includes(t)
      );
    if (p.length) b.push("Pruebas sin resultado conforme: " + p.join(", "));
  }
  if (n === 20 || n === 21) {
    const p = pruebasPendientes(x.pruebas, Number(x.p.bateria_kwh) > 0);
    const q = n === 20 ? p.filter(t => t === "Comunicación y monitoreo") : p;
    if (q.length) b.push("Pruebas sin resultado conforme: " + q.join(", "));
  }
  const firmada = t => x.actas.some(a => a.tipo === t && a.firmas && a.firmas.cliente && a.firmas.supervisor && !a.anulada);
  if (n === 23 && !firmada("PROV")) b.push("Falta el acta de entrega provisional firmada por cliente y supervisor");
  if (n === 24) {
    const o = x.obs.filter(o => o.estado !== "Resuelta").length;
    if (o) b.push(`${o} observación(es) sin resolver`);
  }
  if (n === 25) {
    if (!firmada("DEF")) b.push("Falta el acta de entrega definitiva firmada por cliente y supervisor");
    // Una corrección posterior a la validación del hito deja sin efecto la aprobación: no se entrega así.
    if (!(x.ext || {}).validado) b.push("Los datos del proyecto presentado quedaron sin validación profesional");
    if (!comp.diseno) b.push("El diseño definitivo quedó sin aprobación");
    if (!comp.aprobado) b.push("La última versión del cómputo no está aprobada");
    const i = x.cambios.filter(c => !c.rechazado && c.paso < 8).length;
    if (i) b.push(`${i} orden(es) de cambio sin cierre documental`);
  }
  return b;
}

function avance(p, hitos, pesos = {}) {
  let s = 0,
    w = 0;
  for (const h of T.HITOS) {
    if (!aplica(h, p)) continue;
    const d = hitos.get(h.n) || {},
      k = vacio(pesos[h.n]) ? 1 : Number(pesos[h.n]);
    w += k;
    s += k * (d.estado === "VALIDADO" ? 100 : Math.min(95, Number(d.pct) || 0));
  }
  return w ? Math.round(s / w) : 0;
}

// El estado se deduce de los registros: nadie lo cambia a mano
function estado(x) {
  const v = n => (x.hitos.get(n) || {}).estado === "VALIDADO",
    ini = n => ["INICIADO", "CONCLUIDO", "VALIDADO"].includes((x.hitos.get(n) || {}).estado);
  if (x.p.cerrado) return 15;
  if (v(25)) return 14;
  if (v(23)) return x.obs.some(o => o.estado !== "Resuelta") ? 13 : 12;
  if (v(17) || ini(18) || ini(19)) return 11;
  if ([9, 10, 11, 12, 13, 14, 15, 16, 17].some(ini)) return 10;
  if ((v(7) || v(8)) && (x.p.cuadrilla || []).length && x.p.inicio) return 9;
  if (v(7)) return 8;
  if (x.compras.some(c => !c.rechazada)) return 7;
  if ((x.comp || {}).diseno || (x.comp || {}).ajustes) return 6;
  if (v(2) || (x.insp || {}).general) return 5;
  if (v(1)) return x.p.fecha_insp ? 4 : 3;
  return x.p.direccion && x.p.cliente && !(x.ext || {}).validado ? 2 : 1;
}

export const NUCLEO = {
  r2,
  vacio,
  hoy,
  evaluar,
  completar,
  sustituir,
  fuentes,
  computo,
  presupuesto,
  verificar,
  dudasTecho,
  techoHabilita,
  evaluarCheck,
  permiso,
  resultado,
  pruebasPendientes,
  aplica,
  bloqueosInicio,
  bloqueosCierre,
  avance,
  estado,
};
