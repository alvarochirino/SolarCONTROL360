/**
 * Dibujo de pantallas y arranque.
 */
import { APP, B, GASTOS, NOT } from "../enlaces.js";
import { api } from "../api/index.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { G, L, S } from "../base/estado.js";
import { $, esc } from "../base/formato.js";
import { puede } from "../base/permisos.js";
import { decorarAcceso, entrar, pedirAcceso } from "./acceso.js";
import { acc, ico, vac, visor } from "./componentes.js";
import { NAV, TABS, actual, fijarActual, ruta } from "./navegacion.js";
import { portal } from "./portalCliente.js";
import { V } from "./registroVistas.js";

/* ---------- pintar ---------- */
let previo = "";

export function render() {
  if (S.portal) return;
  const r = ruta();
  document
    .querySelectorAll("#nav a")
    .forEach(a => a.toggleAttribute("aria-current", a.hash === "#" + r.v || (r.v === "proyecto" && a.hash === "#proyectos")));
  const banda =
    S.rol !== S.rolReal
      ? `<div class="banda">Viendo como ${esc(T.ROLES[S.rol][0])}. ${acc("Volver a mi perfil", "probar", [""], "chico")}</div>`
      : S.listo && S.rolReal === "CONSULTA"
        ? `<div class="banda">Su cuenta puede consultar, pero todavía no tiene un perfil de trabajo. Pídalo al administrador, por favor.</div>`
        : "";
  let html;
  try {
    html =
      !S.listo && !L("proyectos").length
        ? vac(
            S.lento
              ? "La base no responde todavía. Revisar la conexión; la pantalla se actualiza sola."
              : "Cargando la información de obra…"
          )
        : banda + V[r.v](r);
  } catch (e) {
    console.error(e);
    html = vac("No se pudo mostrar esta pantalla: " + esc(e.message));
  }
  if (html === previo) return GASTOS.marca();
  const m = $("#main"),
    ac = document.activeElement,
    id = ac && m.contains(ac) ? ac.id : "",
    ss = id && ac.selectionStart,
    ab = new Set([...m.querySelectorAll("details[open] > summary")].map(s => s.textContent)),
    tx = (m.querySelector(".tabs") || {}).scrollLeft,
    bit = $("#bitacora") && $("#bitacora").innerHTML;
  m.innerHTML = previo = html;
  m.querySelectorAll("details").forEach(d => {
    if (ab.has(d.querySelector("summary").textContent)) d.open = true;
  });
  const v = m.querySelector("[data-visor]");
  if (v) v.append(visor);
  if (bit && $("#bitacora")) $("#bitacora").innerHTML = bit;
  const tb = m.querySelector(".tabs");
  if (tb) {
    if (tx !== undefined) tb.scrollLeft = tx;
    const c = tb.querySelector("[aria-current]");
    if (c && (c.offsetLeft < tb.scrollLeft || c.offsetLeft + c.offsetWidth > tb.scrollLeft + tb.clientWidth))
      tb.scrollLeft = c.offsetLeft - 40;
  }
  if (id) {
    const e = document.getElementById(id);
    if (e) {
      e.focus({ preventScroll: true });
      try {
        e.setSelectionRange(ss, ss);
      } catch {}
    }
  }
  GASTOS.marca();
}

document.addEventListener("input", e => {
  const k = e.target.dataset && e.target.dataset.filtro;
  if (k) {
    S.filtro[k] = e.target.value;
    B.pintar();
  }
  if (e.target.id === "selp") {
    fijarActual(e.target.value);
    try {
      localStorage.setItem("sc360-proy", actual);
    } catch {}
    B.pintar();
  }
});

document.addEventListener("click", e => {
  const s = e.target.closest("[data-seg]");
  if (s) {
    S.filtro[s.dataset.seg] = s.dataset.v;
    B.pintar();
  }
  if (e.target.closest("#menu")) document.body.classList.toggle("abierto");
  else if (e.target.closest("#nav a") || !e.target.closest("#nav")) document.body.classList.remove("abierto");
});

let ultima = "";

addEventListener("hashchange", () => {
  const r = ruta(),
    k = r.v + (r.id || "") + (r.tab || "") + (r.h || "");
  if (k !== ultima) {
    ultima = k;
    visor.dataset.doc = "";
    if (r.tab !== "documento") visor.innerHTML = "<p>Elegir un documento para verlo junto a los datos.</p>";
    scrollTo(0, 0);
  }
  render();
  B.pintar();
});

/* ---------- arranque ---------- */
async function iniciar() {
  $("#nav").innerHTML =
    NAV.map(([k, t, d]) => `<a href="#${k}">${ico(d)}${t}</a>`).join("") +
    `<p id="yo"></p><button data-acc="salir">Salir</button>`;
  decorarAcceso();
  render();
  api.noticias.leer().then(mostrarNoticias, () => {});
  let yo;
  try {
    yo = await api.sesion.actual();
  } catch {
    return pedirAcceso({ sinConexion: 1 });
  }
  if (!yo || yo.debeCambiar) return pedirAcceso({ cambiar: !!yo });
  S.usuario = yo;
  S.uid = yo.id;
  S.nombres[yo.id] = yo.nombre;
  api.sesion.cuandoSePierda(() => pedirAcceso({ vencida: 1 }));
  api.eventos.escuchar("noticias", () => api.noticias.leer().then(mostrarNoticias, () => {}));
  if (yo.tipo === "CLIENTE") {
    await iniciarPortal();
    return api.eventos.conectar();
  }
  await iniciarEquipo();
  api.eventos.conectar();
}

/** Quién entró y con qué perfil, al pie del menú. */
function mostrarCuenta() {
  const p = G("personal", (G("staff", S.uid) || {}).persona);
  $("#yo").innerHTML = `<b>${esc(p ? p.nombre : S.usuario.nombre)}</b>${esc(T.ROLES[S.rolReal][0])}`;
}

function mostrarNoticias(d) {
  S.noticias = d;
  decorarAcceso();
  if (S.portal && location.hash === "#noticias") $("#main").innerHTML = NOT.html(1);
  B.pintar();
}

/** El cliente sólo ve su resumen publicado y sus mensajes. */
async function iniciarPortal() {
  S.portal = 1;
  entrar();
  let d = null,
    e = null;
  const mostrar = () => portal(S.uid, d, e, x => ((e = x), mostrar()));
  const leer = async () => {
    const r = await api.portal.mio();
    d = r.portal;
    e = r.entrada;
    if (!(document.activeElement || {}).matches?.("textarea")) mostrar();
  };
  addEventListener("hashchange", mostrar);
  api.eventos.escuchar("portal", () => leer().catch(() => {}));
  api.eventos.escuchar("entrada", () => leer().catch(() => {}));
  await leer().catch(() => mostrar());
}

/** El equipo trabaja con las colecciones completas en memoria, que se actualizan en vivo. */
async function iniciarEquipo() {
  S.owner = S.usuario.propietario;
  S.rol = S.rolReal = S.usuario.rol;
  S.conectado = true;
  mostrarCuenta();
  entrar();
  render();
  await B.recuperarCola();
  if (puede("ia") || puede("documentos"))
    api.asistente.limites().then(
      l => {
        S.ia = l.disponible ? { limits: async () => l, json: api.asistente.json } : null;
        S.iaWeb = !!(l.disponible && l.webSearch);
        B.pintar();
      },
      () => {}
    );
  B.leerCuentas();
  const enc = new Set(),
    t10 = setTimeout(() => {
      S.lento = true;
      B.pintar();
    }, 10000);
  const leida = c => {
    enc.add(c);
    if (enc.size !== B.COLS.length) return;
    S.listo = true;
    S.lento = false;
    clearTimeout(t10);
  };
  for (const c of B.COLS)
    api.registros.suscribir(
      c,
      m => {
        B.superponer(c, m);
        S.D[c] = m;
        if (c === "staff" && !S.owner) {
          const f = m.get(S.uid),
            r = f && T.ROLES[f.rol] ? f.rol : "CONSULTA";
          if (S.rol === S.rolReal) S.rol = r;
          S.rolReal = r;
        }
        if (["staff", "personal"].includes(c)) mostrarCuenta();
        leida(c);
        B.pintar();
      },
      e => {
        console.warn(c, e);
        leida(c);
        B.aviso(
          "No se pudo leer la información de obra. Lo que registre quedará en este dispositivo hasta recuperar la conexión.",
          1
        );
        B.pintar();
      }
    );
  B.pintarRed();
  B.vaciar();
}

Object.assign(APP, { actual: () => actual, render, visor, iniciar, ruta, TABS });
