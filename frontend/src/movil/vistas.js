/**
 * App de campo · pantallas.
 */
import { APP, B, COT, GASTOS, O } from "../enlaces.js";
import { PEDIDO } from "@sc360/compartido/gastos.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De, L, S } from "../base/estado.js";
import { esc, f10, num } from "../base/formato.js";
import { puede } from "../base/permisos.js";
import { textoPedido } from "../formularios/pedidos.js";
import { ANTES, HC, SEG, guia } from "./mensajes.js";
import { actual, btn, faltanFotos, form, paso } from "./pasos.js";
import { hoy, nombre, persona, saludo } from "./persona.js";

const V = {
  inicio(x) {
    const [t, d, b] = paso(x),
      sg = x.segs.find(s => s.fecha === x.dia && s.autorizado),
      jr = De("jornadas", x.p.id).find(j => j.fecha === x.dia),
      p = x.p.id,
      h = actual(x),
      pg = S.pend.size;
    return `<section class="ch"><div><h1>${saludo()}${nombre() ? ", " + esc(nombre()) : ""}</h1><p>Gracias por estar aquí. Esta es su obra de hoy.</p></div><select id="selp" aria-label="Obra">${O.visibles()
      .map(q => `<option value="${esc(q.id)}" ${q.id === p ? "selected" : ""}>${esc(q.codigo)} · ${esc(q.cliente)}</option>`)
      .join(
        ""
      )}</select><p class="cdir">${esc(x.p.direccion)}${x.p.lat ? ` · <a href="https://www.google.com/maps?q=${+x.p.lat},${+x.p.lon}" target="_blank" rel="noopener">Cómo llegar</a>` : ""}</p></section>
      ${guia(h ? h.riesgo : "")}${GASTOS.inicio()}<section class="sig"><small>Su siguiente paso</small><h2>${esc(t)}</h2><p>${esc(d)}</p>${b}</section>
      <ul class="est3"><li class="${jr ? "si" : ""}">Ingreso ${jr ? esc(jr.ingreso) : "pendiente"}</li><li class="${sg ? "si" : ""}">${sg ? "Trabajo autorizado" : "Sin autorización"}</li><li class="${pg ? "" : "si"}">${pg ? pg + " por enviar" : "Todo enviado"}</li></ul>
      <div class="cg">${[
        ["Tomar fotografía", `data-ir="campo-fotos"`, "M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 .1 0"],
        [
          "Escanear equipos",
          `data-acc="escaner" data-args="${esc(p)}"`,
          "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 8v8M10 8v8M13 8v8M17 8v8",
        ],
        [
          "Recibir materiales",
          `data-ir="campo-recibir"`,
          "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1",
        ],
        ["Gastos y pagos", `data-ir="campo-gastos"`, "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6"],
        [
          "Calcular un sistema",
          `data-ir="campo-estimar"`,
          "M5 3h14v18H5zM8 6h8v4H8zM8.500 14h.1M12 14h.1M15.500 14h.1M8.500 17.500h.1M12 17.500h.1M15.500 17.500h.1",
        ],
        ["Pedir transporte", form("transporte", p), "M2 6h12v10H2zM14 9h4l4 4v3h-8M6 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1"],
        ["Hacer una observación", form("obscampo", p), "M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5"],
        ["Avisar un riesgo", form("incidente", p), "M12 3 2 20h20zM12 9v5M12 17v.1"],
        [
          jr && !jr.cierre ? "Cerrar mi jornada" : "Mi jornada",
          jr ? form("jornada", p, jr.id) : form("jornada", p),
          "M12 3a9 9 0 1 0 .1 0M12 7v5l4 2",
        ],
      ]
        .map(([t2, a, i]) => `<button ${a}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${i}"/></svg>${t2}</button>`)
        .join("")}</div>`;
  },
  etapas(x) {
    return `<h1>Etapas de la obra</h1><p>Toque una etapa para ver qué hacer y qué fotografiar.</p>${guia((actual(x) || {}).riesgo || "")}<ol class="ce">${HC.filter(
      h => N.aplica(h, x.p)
    )
      .map(h => {
        const d = x.hitos.get(h.n) || {},
          e = d.estado || "PENDIENTE",
          ff = faltanFotos(h, x).length;
        return `<li><button data-ir="campo-etapa-${h.n}" class="${e.toLowerCase()}"><b>${h.n}</b><span><strong>${esc(h.nombre)}</strong><small>${{ PENDIENTE: "Pendiente", INICIADO: "En curso", CONCLUIDO: "Terminada, el supervisor la revisará", VALIDADO: "Aprobada. Buen trabajo" }[e]}${ff && e !== "VALIDADO" ? ". Falta fotografía" : ""}</small></span></button></li>`;
      })
      .join("")}</ol>`;
  },
  etapa(x, n) {
    const h = T.HITOS[n - 1];
    if (!h || !N.aplica(h, x.p)) return `<p>Esta etapa no corresponde a la obra.</p>`;
    const d = x.hitos.get(n) || {},
      e = d.estado || "PENDIENTE",
      bi = e === "PENDIENTE" ? N.bloqueosInicio(n, x) : [],
      elec = h.riesgo.includes("E") && n !== 10,
      lo = x.lotos.some(l => l.hito === n),
      p = x.p.id,
      ff = faltanFotos(h, x),
      listo = e === "INICIADO" && !ff.length && (!elec || lo);
    return `<button class="volver" data-ir="campo-etapas">Volver a las etapas</button><h1>${esc(h.nombre)}</h1>${guia(h.riesgo)}${ANTES[n] ? `<ul class="antes">${ANTES[n].map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      ${e === "VALIDADO" ? `<p class="okc">Esta etapa ya fue aprobada. Muchas gracias por su trabajo.</p>` : e === "CONCLUIDO" ? `<p class="okc">Gracias, quedó como terminada. Su supervisor la revisará.</p>` : bi.length ? `<div class="aunno"><b>Todavía no conviene empezar. Falta:</b><ul>${bi.map(b => `<li>${esc(b)}</li>`).join("")}</ul>${bi.some(b => /seguridad de hoy/.test(b)) ? btn("Hacer la revisión de seguridad", form("checklist", p), "pri") : ""}</div>` : ""}
      ${e === "PENDIENTE" && !bi.length ? btn("Empezar esta etapa", form("empezar", p, n), "pri") : ""}
      ${elec && e !== "VALIDADO" ? `<section class="cs ${lo ? "ok" : ""}"><b>Bloqueo y medición eléctrica</b><p>${lo ? "Registrado. Gracias." : "Antes de tocar conductores, bloquee, etiquete, mida y regístrelo."}</p>${btn(lo ? "Agregar otro registro" : "Registrar bloqueo", form("loto", p))}</section>` : ""}
      ${(h.fotos.length ? h.fotos : ["INMUEBLE"])
        .map(c => {
          const fs = x.fotos.filter(f => f.cat === c && !f.anulada),
            nm = T.FOTOS.find(t => t[0] === c)[1];
          return `<section class="cs ${fs.length ? "ok" : ""}"><b>${esc(nm)}</b><p>${fs.length ? `${fs.length} fotografía${fs.length > 1 ? "s" : ""}. Puede agregar más.` : h.fotos.length ? "Necesitamos al menos una fotografía clara." : "Opcional."}</p>${
            fs.length
              ? `<div class="minis">${fs
                  .slice(-6)
                  .map(f => {
                    const u = B.url(f, 1);
                    return `<button ${form("foto", f.id)} aria-label="${esc(f.desc)}"><img ${u ? `src="${esc(u)}"` : `data-local="${esc(f.id)}"`} alt=""></button>`;
                  })
                  .join("")}</div>`
              : ""
          }${btn("Tomar fotografía", `data-acc="fotocampo" data-args="${esc(p)}|${c}|${n}"`, fs.length ? "" : "pri")}</section>`;
        })
        .join("")}
      ${[7, 10, 13, 14].includes(n) ? `<section class="cs"><b>Números de serie</b><p>${De("equipos", p).length} equipos registrados en esta obra.</p>${btn("Escanear equipos", `data-acc="escaner" data-args="${esc(p)}"`)}</section>` : ""}
      ${e === "INICIADO" ? `<section class="sig"><h2>${listo ? "¿Terminó esta etapa?" : "Ya casi"}</h2><p>${listo ? "Revise que el área quede limpia y segura." : "Para terminar falta: " + esc([...ff.map(c => "fotografía de " + T.FOTOS.find(t => t[0] === c)[1].toLowerCase()), ...(elec && !lo ? ["registro de bloqueo eléctrico"] : [])].join(", ")) + "."}</p>${listo ? btn("Sí, terminé", form("terminar", p, n), "pri") : ""}</section>` : ""}
      ${btn("Tengo un imprevisto", form("cambio", p))}`;
  },
  fotos(x) {
    const p = x.p.id,
      h = actual(x),
      pri = h ? h.fotos : [],
      l = T.FOTOS.filter(c => c[0] !== "RESPALDOS" && (c[0] !== "BATERIAS" || +x.p.bateria_kwh > 0)).sort(
        (a, b) => pri.includes(b[0]) - pri.includes(a[0])
      );
    return `<h1>¿Qué va a fotografiar?</h1><p>Elija la etapa y se abrirá su cámara. Procure buena luz y que se vea el detalle.</p>${guia("", "No retroceda para encuadrar cuando esté en altura. Primero ubíquese en un lugar seguro.")}<div class="cf">${l
      .map(([k, n]) => {
        const c = x.fotos.filter(f => f.cat === k && !f.anulada).length;
        return `<button data-acc="fotocampo" data-args="${esc(p)}|${k}|" class="${pri.includes(k) ? "pri" : ""}"><b>${esc(n)}</b><small>${c ? c + (c > 1 ? " fotos" : " foto") : "Sin fotos"}</small></button>`;
      })
      .join("")}</div>`;
  },
  equipos(x) {
    const p = x.p.id,
      e = De("equipos", p),
      D = O.fuentesDe(p).D,
      np = e.filter(q => q.tipo === "Panel solar").length;
    return `<h1>Equipos</h1><p>${np} de ${num(D.n_pan)} paneles registrados. Gracias por cuidar cada número: de él depende la garantía.</p>${btn("Escanear códigos", `data-acc="escaner" data-args="${esc(p)}"`, "pri")}${btn("Escribir un número de serie", form("equipo", p))}${guia("G")}<ul class="cl">${e.map(q => `<li><button ${form("equipo", p, q.id)}><b>${esc(q.serie)}</b><small>${esc(q.tipo)} ${esc(q.marca)} ${esc(q.modelo)} · ${esc(q.estado)}</small></button></li>`).join("") || "<li><p>Todavía no hay equipos registrados.</p></li>"}</ul>`;
  },
  gastos: x => GASTOS.campo(x),
  estimar: () => COT.campo(),
  recibir(x) {
    const p = x.p.id,
      pe = x.compras.filter(c => !c.rechazada && [5, 6].includes(c.paso)),
      rc = x.compras.flatMap(c => (c.recepciones || []).map(r => ({ c, r })));
    return `<h1>Recepción de materiales</h1><p>Cuente, revise el estado y fotografíe antes de firmar al proveedor. Si algo llega dañado, regístrelo con confianza.</p>${guia("", "Al descargar, levante entre dos, con la espalda recta, y mantenga libre el paso.")}${
      pe
        .map(
          c =>
            `<section class="cs"><b>${esc(c.codigo)}</b><p>${esc(c.proveedor)} · ${(k => (k === 1 ? "1 material por recibir" : k + " materiales por recibir"))(c.items.filter(i => (i.ok || 0) < i.cant).length)}${c.entrega ? ` · previsto ${f10(c.entrega)}` : ""}</p><details><summary>Ver la lista</summary><ul>${c.items
              .filter(i => (i.ok || 0) < i.cant)
              .map(i => `<li>${esc(i.desc)}: ${num(i.cant - (i.ok || 0))} ${esc(i.u)}</li>`)
              .join(
                ""
              )}</ul></details>${puede("recepcion") ? btn("Registrar recepción", form("recepcion", c.id), "pri") : "<p>Este perfil no registra recepciones.</p>"}</section>`
        )
        .join("") || `<p class="okc">No hay entregas pendientes. Le avisaremos aquí cuando haya una orden de compra.</p>`
    }<h2>Pedidos de material</h2>${puede("pedido") ? btn("Pedir material", form("pedido", p)) : ""}${De("pedidos", p)
      .filter(q => q.creadoPor === S.uid && q.estado !== "ANULADO")
      .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
      .slice(0, 6)
      .map(
        q =>
          `<section class="cs ${q.estado === "TECNICO" ? "ok" : ""}"><b>${esc(q.codigo)}</b> <span class="pil">${PEDIDO[q.estado]}</span>${textoPedido(q)}${q.estado === "PENDIENTE" ? btn("Anular", `data-acc="anularpedido" data-args="${esc(q.id)}"`) : ""}${q.estado === "TECNICO" ? btn("Registrar la compra", form("gasto", p), "pri") : ""}${["ALMACEN", "OFICINA", "TECNICO"].includes(q.estado) ? btn("Ya lo tengo", `data-acc="pedidoatendido" data-args="${esc(q.id)}"`) : ""}</section>`
      )
      .join(
        ""
      )}${btn("Observar un material o equipo", form("obscampo", p, "Material o equipo"))}${btn("Registrar un daño", form("dano", p))}${rc.length ? `<h2>Ya recibido</h2><ul class="cl">${rc.map(({ r }) => `<li><p><b>${f10(r.fecha)} · ${esc(r.factura)}</b><br>${esc(r.resultado)}, recibió ${esc(r.responsable)}</p></li>`).join("")}</ul>` : ""}`;
  },
  perfil() {
    const p = persona(),
      r = T.ROLES[S.rol],
      mias = c => L(c).filter(q => q.creadoPor === S.uid).length,
      ab = (O.cfg().beneficios || {})[S.rol] || [],
      v = (si, f, t) =>
        `<li class="${si === "Sí" && f >= hoy() ? "si" : "no"}"><b>${t}</b>${si !== "Sí" ? "Sin capacitación registrada" : f < hoy() ? "Vencida el " + f10(f) + ". Pida su renovación, por favor" : "Vigente hasta el " + f10(f)}</li>`;
    return `<section class="ch"><h1>${esc(p ? p.nombre : S.nombres[S.uid] || "Mi perfil")}</h1><p>${esc(r[0])}${p ? " · " + esc([p.cargo === r[0] ? "" : p.cargo, p.especialidad].filter(Boolean).join(", ")) : ""}</p></section>
      <h2>Mis habilitaciones</h2>${p ? `<ul class="hab">${v(p.capAltura, p.venceAltura, "Trabajo en altura")}${v(p.capElec, p.venceElec, "Trabajo eléctrico")}</ul>` : `<p>Su cuenta todavía no está vinculada con su ficha de personal. Pídaselo al administrador, por favor.</p>`}
      <h2>Lo que usted puede hacer</h2><ul class="perm">${PERM.map(([k, t]) => `<li class="${k === 1 || puede(k) ? "si" : "no"}">${t}</li>`).join("")}</ul>
      <h2>Beneficios de su perfil</h2><ul class="perm">${["Su trabajo queda registrado a su nombre, con fecha y fotografía", "Puede detener una tarea insegura y dejarlo registrado", "Puede seguir registrando si se corta la señal con la app abierta", ...ab].map(t => `<li class="si">${esc(t)}</li>`).join("")}</ul>${ab.length ? "" : `<p class="nota">La empresa puede agregar aquí los beneficios que otorga a este perfil.</p>`}
      <h2>Mi aporte</h2><ul class="est3 ap"><li><b>${mias("fotos")}</b> fotografías</li><li><b>${mias("equipos")}</b> equipos</li><li><b>${mias("jornadas")}</b> jornadas</li></ul>
      ${btn("Noticias del sector solar", `data-ir="noticias"`)}${btn("Todos los consejos de seguridad", `data-ir="campo-consejos"`)}${S.rol !== "TECNICO" ? btn("Ir a la consola completa", `data-ir="inicio"`) : ""}${btn("Salir", `data-acc="salir"`)}`;
  },
  consejos() {
    return `<button class="volver" data-ir="campo-perfil">Volver</button><h1>Consejos de seguridad</h1><p>Recordatorios generales. Siempre mandan el plan de trabajo, los manuales y las indicaciones de su responsable.</p>${[
      ["A", "En altura"],
      ["E", "Con electricidad"],
      ["G", "En toda la obra"],
    ]
      .map(
        ([k, t]) =>
          `<h2>${t}</h2><ul class="antes">${SEG.filter(s => s[0] === k)
            .map(s => `<li>${esc(s[1])}</li>`)
            .join("")}</ul>`
      )
      .join("")}`;
  },
};

const PERM = [
  ["estimar", "Calcular sistemas y enviarlos a la oficina"],
  ["gasto", "Registrar compras, material usado y transporte"],
  ["fotos", "Tomar y cargar fotografías"],
  ["equipos", "Registrar equipos y números de serie"],
  ["recepcion", "Recibir materiales y anotar diferencias"],
  ["pedido", "Pedir material"],
  ["observaciones", "Hacer observaciones"],
  ["hito_avance", "Iniciar y terminar etapas"],
  ["jornada", "Registrar la jornada"],
  ["seguridad", "Hacer la revisión de seguridad y el bloqueo eléctrico"],
  ["incidentes", "Avisar incidentes y riesgos"],
  ["cambio", "Registrar imprevistos"],
  ["pruebas", "Registrar mediciones y pruebas"],
  ["hito_validar", "Aprobar etapas (lo hace el supervisor)"],
  ["seg_autorizar", "Autorizar trabajos (lo hace seguridad)"],
  ["pagar", "Pagar por QR (lo hace la oficina)"],
  ["aprobar_computo", "Aprobar presupuestos (lo hace el director técnico)"],
];

/* ---------- armazón ---------- */
const TAB = [
  ["inicio", "Inicio", "M3 11 12 4l9 7v9h-6v-6H9v6H3z"],
  ["etapas", "Etapas", "M5 4h14v4H5zM5 10h14v4H5zM5 16h14v4H5z"],
  ["fotos", "Fotos", "M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 .1 0"],
  ["gastos", "Gastos", "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6"],
  ["equipos", "Equipos", "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8v8M12 8v8M16 8v8"],
  ["perfil", "Mi perfil", "M12 4a4 4 0 1 0 .1 0M4 21c0-7 16-7 16 0"],
];

export function html(h) {
  const m = h.match(/^campo(?:-(\w+))?(?:-(\d+))?$/) || [],
    v = V[m[1]] ? m[1] : "inicio",
    ps = O.visibles(),
    p =
      ps.find(q => q.id === APP.actual()) ||
      ps.find(q => T.ESTADOS[O.ctx(q.id).estado - 1] === "Instalación en ejecución") ||
      ps[0];
  const c = ["perfil", "consejos", "estimar"].includes(v)
    ? V[v]()
    : p
      ? V[v](O.ctx(p.id), +m[2])
      : `<section class="ch"><h1>${saludo()}${nombre() ? ", " + esc(nombre()) : ""}</h1><p>Bienvenido. Todavía no tiene una obra asignada. En cuanto su supervisor la asigne, la verá aquí.</p></section>${guia("")}${puede("estimar") ? btn("Calcular un sistema", `data-ir="campo-estimar"`, "pri") : ""}`;
  return `<div class="camp">${c}</div><nav class="ctab" aria-label="App de campo">${TAB.map(([k, t, d]) => `<a href="#campo${k === "inicio" ? "" : "-" + k}" ${k === v || (k === "etapas" && v === "etapa") ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</a>`).join("")}</nav>`;
}
