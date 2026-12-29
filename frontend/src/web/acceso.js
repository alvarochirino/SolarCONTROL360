/**
 * Pantalla de acceso: pide la cuenta y, con la sesión abierta, da paso directo a la consola (o al portal del cliente).
 */
import { NOT } from "../enlaces.js";
import { api } from "../api/index.js";
import { aviso } from "../base/interfaz.js";
import { S } from "../base/estado.js";
import { $ } from "../base/formato.js";
import { A } from "../base/registro.js";
import { consejo } from "./consejos.js";

/** Recuerda en esta pestaña que ya entró, para que al recargar no aparezca un instante el acceso (public/inicio.js). */
const recordar = si => {
  try {
    if (si) sessionStorage.setItem("sc360-in", "1");
    else sessionStorage.removeItem("sc360-in");
  } catch {}
};

const mostrar = si => {
  $("#acceso").hidden = !si;
  document.body.classList.toggle("enacceso", si);
};

/** Fondo según la hora, consejo de seguridad y noticias. */
export function decorarAcceso() {
  const h = new Date().getHours(),
    nn = NOT.breves(3);
  $("#acceso").dataset.hora = (h >= 5 && h < 8) || (h >= 17 && h < 19) ? "amanecer" : h >= 8 && h < 17 ? "dia" : "noche";
  $("#acc-seg").textContent = consejo();
  $("#acc-not").innerHTML = nn;
  $("#acc-not").parentElement.hidden = !nn;
}

/** Con la sesión comprobada no hay nada que elegir. Se respeta el enlace con el que llegó. */
export function entrar() {
  recordar(true);
  if (!location.hash || /^#campo/.test(location.hash)) history.replaceState(null, "", "#inicio"); // #campo: enlaces antiguos
  mostrar(false);
}

/** Pide la cuenta, o cambiar la contraseña temporal la primera vez. */
export function pedirAcceso({ cambiar, vencida, sinConexion } = {}) {
  const e = $("#acc-cuerpo");
  recordar(false);
  mostrar(true);
  if (sinConexion) {
    e.innerHTML = `<h1>Sin conexión</h1><p>No se pudo comprobar su sesión. Revise la señal y vuelva a intentar, por favor.</p><button class="b pri" data-acc="recargar">Reintentar</button>`;
    return;
  }
  const campo = (k, l, tipo, auto) =>
    `<label for="ac-${k}">${l}</label><input id="ac-${k}" name="${k}" type="${tipo}" autocomplete="${auto}" required>`;
  e.innerHTML = cambiar
    ? `<h1>Elija su contraseña</h1><p>La temporal deja de servir.</p><form>${campo("actual", "Contraseña temporal", "password", "current-password")}${campo("nueva", "Contraseña nueva, de 10 caracteres o más", "password", "new-password")}<p class="error" role="alert"></p><button class="b pri" type="submit">Guardar y entrar</button></form>`
    : `<h1>Bienvenido</h1><p>${vencida ? "Su sesión terminó. Entre otra vez, por favor." : "Entre con la cuenta que le dio la empresa."}</p><form>${campo("correo", "Correo", "email", "username")}${campo("clave", "Contraseña", "password", "current-password")}<p class="error" role="alert"></p><button class="b pri" type="submit">Ingresar</button></form>`;
  const f = e.querySelector("form");
  if (matchMedia("(pointer: fine)").matches) f.querySelector("input").focus(); // en el teléfono taparía la pantalla con el teclado
  f.onsubmit = async ev => {
    ev.preventDefault();
    const b = f.querySelector("[type=submit]"),
      v = k => f.elements[k].value;
    b.disabled = true;
    f.querySelector(".error").textContent = "";
    try {
      if (cambiar) await api.sesion.cambiarClave(v("actual"), v("nueva"));
      else await api.sesion.entrar(v("correo"), v("clave"));
      recordar(true);
      location.reload();
    } catch (x) {
      f.querySelector(".error").textContent = x.message;
      b.disabled = false;
    }
  };
}

A.recargar = () => location.reload();

A.salir = async () => {
  const n = S.pend.size;
  if (n && navigator.onLine === false) return aviso(`Hay ${n} registro(s) sin enviar. Conéctese antes de salir, por favor.`, 1);
  await api.sesion.salir();
  navigator.serviceWorker?.controller?.postMessage("olvidar");
  recordar(false);
  history.replaceState(null, "", "/#inicio");
  location.reload();
};
