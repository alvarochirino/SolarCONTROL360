/**
 * Pantalla de acceso.
 */
import { CAMPO, NOT } from "../enlaces.js";
import { api } from "../api/index.js";
import { aviso } from "../base/interfaz.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { S } from "../base/estado.js";
import { $, esc } from "../base/formato.js";
import { A } from "../base/registro.js";
import { render } from "./aplicacion.js";

/* ---------- acceso ---------- */
export const enSesion = () => {
  try {
    return sessionStorage.getItem("sc360-in") === "1";
  } catch {
    return !$("#acceso") || $("#acceso").hidden;
  }
};

export const INI = { TECNICO: "campo" };

export function acceso(d) {
  const e = $("#acc-cuerpo");
  if (!e) return;
  const nom = CAMPO.nombre(),
    h = new Date().getHours();
  $("#acceso").dataset.hora = (h >= 5 && h < 8) || (h >= 17 && h < 19) ? "amanecer" : h >= 8 && h < 17 ? "dia" : "noche";
  $("#acc-seg").textContent = CAMPO.consejo();
  const nn = NOT.breves(3);
  $("#acc-not").innerHTML = nn;
  $("#acc-not").parentElement.hidden = !nn;
  if (!d) return;
  if (d.sin || d.cambiar || d.sinConexion) return formularioDeAcceso(e, d);
  e.innerHTML = d.cliente
    ? `<h1>${CAMPO.saludo()}</h1><p>Siga el avance de su instalación solar.</p><button class="b pri" data-acc="entrar" data-args="">Ingresar a mi portal</button>`
    : `<h1>${CAMPO.saludo()}${nom ? ", " + esc(nom) : ""}</h1><p>${S.rolReal === "CONSULTA" ? `Su cuenta puede consultar, pero todavía no tiene un perfil de trabajo. Pídalo al administrador, por favor.</p>` : `Perfil: <b>${esc(T.ROLES[S.rolReal][0])}</b></p>`}${(INI[
        S.rolReal
      ]
        ? [["campo", "Ingresar a mi obra"]]
        : [
            ["inicio", "Ingresar a la consola"],
            ["campo", "Abrir la app de campo"],
          ]
      )
        .map(([k, t], i) => `<button class="b ${i ? "" : "pri"}" data-acc="entrar" data-args="${k}">${t}</button>`)
        .join("")}`;
}

A.entrar = k => {
  try {
    sessionStorage.setItem("sc360-in", "1");
  } catch {}
  $("#acceso").hidden = true;
  document.body.classList.remove("enacceso");
  if (k && (k === "campo" || !location.hash || /^#(inicio|campo)/.test(location.hash))) location.hash = k;
  scrollTo(0, 0);
  render();
};

/** Entrar, o cambiar la contraseña temporal la primera vez. */
function formularioDeAcceso(e, d) {
  if (d.sinConexion) {
    e.innerHTML = `<h1>Sin conexión</h1><p>No se pudo comprobar su sesión. Revise la señal y vuelva a intentar, por favor.</p><button class="b pri" data-acc="recargar">Reintentar</button>`;
    return;
  }
  const campo = (k, l, tipo, auto) =>
    `<label for="ac-${k}">${l}</label><input id="ac-${k}" name="${k}" type="${tipo}" autocomplete="${auto}" required>`;
  e.innerHTML = d.cambiar
    ? `<h1>${CAMPO.saludo()}</h1><p>Elija su contraseña. La temporal deja de servir.</p><form>${campo("actual", "Contraseña temporal", "password", "current-password")}${campo("nueva", "Contraseña nueva, de 10 caracteres o más", "password", "new-password")}<p class="error" role="alert"></p><button class="b pri" type="submit">Guardar y entrar</button></form>`
    : `<h1>Bienvenido</h1><p>${d.vencida ? "Su sesión terminó. Entre otra vez, por favor." : "Entre con la cuenta que le dio la empresa."}</p><form>${campo("correo", "Correo", "email", "username")}${campo("clave", "Contraseña", "password", "current-password")}<p class="error" role="alert"></p><button class="b pri" type="submit">Ingresar</button></form>`;
  if (d.vencida) A.mostrarAcceso();
  const f = e.querySelector("form");
  f.onsubmit = async ev => {
    ev.preventDefault();
    const b = f.querySelector("[type=submit]"),
      v = k => f.elements[k].value;
    b.disabled = true;
    f.querySelector(".error").textContent = "";
    try {
      if (d.cambiar) await api.sesion.cambiarClave(v("actual"), v("nueva"));
      else await api.sesion.entrar(v("correo"), v("clave"));
      location.reload();
    } catch (x) {
      f.querySelector(".error").textContent = x.message;
      b.disabled = false;
    }
  };
}

A.recargar = () => location.reload();

A.mostrarAcceso = () => {
  try {
    sessionStorage.removeItem("sc360-in");
  } catch {}
  $("#acceso").hidden = false;
  document.body.classList.add("enacceso");
};

A.salir = async () => {
  const n = S.pend.size;
  if (n && navigator.onLine === false) return aviso(`Hay ${n} registro(s) sin enviar. Conéctese antes de salir, por favor.`, 1);
  await api.sesion.salir();
  navigator.serviceWorker?.controller?.postMessage("olvidar");
  try {
    sessionStorage.removeItem("sc360-in");
  } catch {}
  history.replaceState(null, "", "/#inicio");
  location.reload();
};
