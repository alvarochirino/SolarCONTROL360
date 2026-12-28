/**
 * Motor de formularios y atención de los botones data-form, data-acc y data-ir.
 */
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { $, esc } from "./formato.js";
import { aviso } from "./interfaz.js";
import { enCampo, exige } from "./permisos.js";
import { A, F } from "./registro.js";

let abierto = null;

function campo(c, v) {
  const id = "f-" + c.k,
    val = v ?? c.def ?? "",
    at = `id="${id}" name="${c.k}" ${c.req ? "required" : ""}`;
  let h;
  if (c.t === "nota") return `<p class="nota ancho">${c.l}</p>`;
  if (c.t === "titulo") return `<h3 class="ancho">${esc(c.l)}</h3>`;
  if (c.t === "sel")
    h = `<select ${at}>${c.req && val !== "" ? "" : `<option value="">Elegir…</option>`}${c.op
      .map(o => {
        const [a, b] = Array.isArray(o) ? o : [o, o];
        return `<option value="${esc(a)}" ${String(a) === String(val) ? "selected" : ""}>${esc(b)}</option>`;
      })
      .join("")}</select>`;
  else if (c.t === "area") h = `<textarea ${at} rows="${c.filas || 3}">${esc(val)}</textarea>`;
  else if (c.t === "multi")
    return `<fieldset class="ancho multi"><legend>${esc(c.l)}</legend>${
      c.op
        .map((o, i) => {
          const [a, b] = Array.isArray(o) ? o : [o, o];
          return `<label class="chk"><input type="checkbox" id="${id}-${i}" name="${c.k}" value="${esc(a)}" ${(val || []).includes(a) ? "checked" : ""}><span>${esc(b)}</span></label>`;
        })
        .join("") || "<small>Sin opciones registradas.</small>"
    }</fieldset>`;
  else if (c.t === "tri")
    return `<fieldset class="ancho tri"><legend>${esc(c.l)}${c.crit ? " <b class='crit'>crítico</b>" : ""}</legend>${[["SI", "Cumple"], ["NO", "No cumple"], ...(c.crit ? [] : [["NA", "No aplica"]])].map(([a, b]) => `<label><input type="radio" id="${id}-${a}" name="${c.k}" value="${a}" ${val === a ? "checked" : ""}><span>${b}</span></label>`).join("")}</fieldset>`;
  else if (c.t === "items")
    return `<fieldset class="ancho items" id="${id}"><legend>${esc(c.l)}${c.req ? " *" : ""}</legend><datalist id="${id}-l">${(c.lista || []).map(o => `<option value="${esc(o.v)}">`).join("")}</datalist><div class="its">${(val && val.length ? val : [{}]).map(i => renglon(c, i)).join("")}</div><button type="button" class="b" data-otro="${c.k}">Agregar otro material</button></fieldset>`;
  else if (c.t === "chk")
    return `<label class="chk ancho"><input type="checkbox" ${at} ${val ? "checked" : ""}><span>${esc(c.l)}</span></label>`;
  else if (c.t === "fotos")
    return `<div class="ancho campo"><label for="${id}">${esc(c.l)}${c.req ? " *" : ""}</label><input type="file" id="${id}" name="${c.k}" accept="image/*" multiple><small>${esc(c.ayuda || "Tomar con la cámara o elegir de la galería.")}</small></div>`;
  else if (c.t === "archivo")
    return `<div class="ancho campo"><label for="${id}">${esc(c.l)}${c.req ? " *" : ""}</label><input type="file" id="${id}" name="${c.k}" accept="${c.acepta || ""}" ${c.varios ? "multiple" : ""}>${c.ayuda ? `<small>${esc(c.ayuda)}</small>` : ""}</div>`;
  else if (c.t === "firma")
    return `<div class="ancho campo"><label>${esc(c.l)}</label><canvas class="firma" id="${id}" data-k="${c.k}" width="640" height="200" aria-label="${esc(c.l)}: firmar con el dedo o el ratón"></canvas><button type="button" class="b chico" data-limpiar="${id}">Borrar firma</button></div>`;
  else
    h = `<input type="${{ num: "text", date: "date", time: "time", tel: "tel", clave: "password" }[c.t] || "text"}" ${c.t === "num" ? 'inputmode="decimal"' : ""} ${at} value="${esc(c.t === "num" && val !== "" ? String(val).replace(".", ",") : val)}" ${c.lista ? `list="${id}-l"` : ""}>${c.lista ? `<datalist id="${id}-l">${c.lista.map(o => `<option value="${esc(o)}">`).join("")}</datalist>` : ""}`;
  return `<div class="campo ${c.ancho || c.t === "area" ? "ancho" : ""}"><label for="${id}">${esc(c.l)}${c.u ? ` <i>${esc(c.u)}</i>` : ""}${c.req ? " *" : ""}</label>${h}${c.ayuda ? `<small>${esc(c.ayuda)}</small>` : ""}</div>`;
}

const renglon = (c, i = {}) => {
  const n = x => (N.vacio(x) ? "" : esc(String(x).replace(".", ","))),
    e = (k, l, v, x = "") => `<label class="${k}">${l}<input data-i="${k}" value="${v}" ${x}></label>`;
  return `<div class="it ${c.precio ? "cp" : ""}">${e("desc", "Material o equipo", esc(i.desc || ""), `list="f-${c.k}-l" placeholder="Escriba y elija de la lista"`)}${e("cant", "Cantidad", n(i.cant), 'inputmode="decimal"')}${e("u", "Unidad", esc(i.u || ""))}${c.precio ? e("precio", "Precio unitario Bs", n(i.precio), 'inputmode="decimal"') : ""}${e("spec", "Especificación", esc(i.spec || ""), 'placeholder="Marca, modelo, medida"')}<button type="button" class="quita" data-quitait aria-label="Quitar este material">Quitar</button></div>`;
};

const aNum = s => {
  const t = s.trim().replace(/\s/g, "");
  return t === "" ? null : Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
};

function leer(spec) {
  const f = $("#dlg form"),
    o = {};
  for (const c of spec.campos) {
    if (!c.k) continue;
    const e = f.elements[c.k];
    if (c.t === "items")
      o[c.k] = [...f.querySelectorAll(`#f-${c.k} .it`)]
        .map(r => {
          const q = k => {
            const x = r.querySelector(`[data-i=${k}]`);
            return x ? x.value.trim() : "";
          };
          return { desc: q("desc"), cant: aNum(q("cant")), u: q("u"), precio: aNum(q("precio")), spec: q("spec") };
        })
        .filter(r => r.desc || r.cant !== null || r.spec);
    else if (c.t === "multi") o[c.k] = [...f.querySelectorAll(`[name="${c.k}"]:checked`)].map(x => x.value);
    else if (c.t === "tri") o[c.k] = (f.querySelector(`[name="${c.k}"]:checked`) || {}).value || "";
    else if (c.t === "chk") o[c.k] = e.checked;
    else if (c.t === "fotos" || c.t === "archivo") o[c.k] = [...e.files];
    else if (c.t === "firma") {
      const cv = $("#f-" + c.k);
      o[c.k] = cv.dataset.usado ? cv.toDataURL("image/png") : "";
    } else if (c.t === "num") {
      let t = e.value.trim().replace(/\s/g, "");
      if (/^Bs$/.test(c.u || "") && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
      const v = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
      o[c.k] = t === "" ? null : Number(v);
    } else o[c.k] = e.value.trim();
  }
  return o;
}

export function abrir(nombre, args = [], previo) {
  const spec = F[nombre](...args);
  if (!spec) return;
  abierto = { nombre, args, spec };
  const v = previo || spec.valores || {};
  const d = $("#dlg");
  d.innerHTML = `<form method="dialog" novalidate><header><h2>${esc(spec.titulo)}</h2><button type="button" class="cerrar" data-cerrar aria-label="Cerrar">×</button></header><div class="cuerpo">${spec.intro ? `<div class="intro">${spec.intro}</div>` : ""}<div class="rej">${spec.campos.map(c => campo(c, v[c.k])).join("")}</div><p class="error" role="alert"></p></div><footer>${spec.quitar ? `<button type="button" class="b" data-quitar>${esc(spec.quitar[0])}</button>` : ""}<button type="button" class="b" data-cerrar>${spec.guardar ? "Cancelar" : "Cerrar"}</button>${spec.guardar ? `<button class="b pri" type="submit">${esc(spec.boton || "Guardar")}</button>` : ""}</footer></form>`;
  if (!d.open) d.showModal();
  d.querySelectorAll("canvas.firma").forEach(firmable);
  d.querySelector(".cuerpo").scrollTop = 0;
  const fm = d.querySelector("form"),
    ver = () =>
      spec.campos.forEach(c => {
        if (!c.si) return;
        const e = d.querySelector("#f-" + c.k),
          w = e && e.closest(".campo,.chk,fieldset");
        if (w) w.hidden = (fm.elements[c.si[0]] || {}).value !== c.si[1];
      });
  ver();
  fm.onchange = ver;
  fm.oninput = ev => {
    const e = ev.target;
    if (e.dataset.i !== "desc") return;
    const c = spec.campos.find(q => "f-" + q.k === e.closest("fieldset").id),
      o = c && c.lista.find(q => q.v === e.value),
      r = e.closest(".it");
    if (o) {
      r.querySelector("[data-i=u]").value = o.u;
      r.querySelector("[data-i=spec]").value = o.spec;
    }
  };
  fm.onclick = ev => {
    const o = ev.target.closest("[data-otro]"),
      q = ev.target.closest("[data-quitait]");
    if (o) {
      const c = spec.campos.find(x => x.k === o.dataset.otro),
        w = o.previousElementSibling;
      w.insertAdjacentHTML("beforeend", renglon(c));
      w.lastElementChild.querySelector("input").focus();
    }
    if (q) {
      const r = q.closest(".it");
      if (r.parentElement.children.length > 1) r.remove();
      else r.querySelectorAll("input").forEach(i => (i.value = ""));
    }
  };
  d.querySelector("form").onsubmit = async ev => {
    ev.preventDefault();
    const o = leer(spec),
      er = d.querySelector(".error"),
      bt = d.querySelector("[type=submit]");
    er.textContent = "";
    const mal = spec.campos.filter(
        c => c.req && (!c.si || o[c.si[0]] === c.si[1]) && (Array.isArray(o[c.k]) ? !o[c.k].length : N.vacio(o[c.k]))
      ),
      nan = spec.campos.filter(c => c.t === "num" && o[c.k] !== null && isNaN(o[c.k]));
    if (nan.length) {
      er.textContent = (enCampo() ? "Por favor, revise el número en: " : "Número no válido en: ") + nan.map(c => c.l).join(", ");
      return;
    }
    if (mal.length) {
      er.textContent = (enCampo() ? "Por favor, complete: " : "Completar: ") + mal.map(c => c.l).join(", ");
      return;
    }
    bt.disabled = true;
    try {
      const r = await spec.guardar(o);
      if (typeof r === "string") {
        er.textContent = enCampo() ? "Por favor, revise esto: " + r : r;
        bt.disabled = false;
        return;
      }
      cerrar();
      if (r !== false) aviso(spec.hecho || (enCampo() ? "Quedó guardado. Muchas gracias." : "Guardado"));
    } catch (e) {
      console.error(e);
      er.textContent = e.message || "No se pudo guardar";
      bt.disabled = false;
    }
  };
}

export function cerrar() {
  const d = $("#dlg");
  if (d.open) d.close();
  d.innerHTML = "";
  abierto = null;
}

function firmable(c) {
  const g = c.getContext("2d");
  g.lineWidth = 3;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = "#12304f";
  let on = 0;
  const p = e => {
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height];
  };
  c.onpointerdown = e => {
    on = 1;
    c.setPointerCapture(e.pointerId);
    g.beginPath();
    g.moveTo(...p(e));
  };
  c.onpointermove = e => {
    if (!on) return;
    g.lineTo(...p(e));
    g.stroke();
    c.dataset.usado = 1;
  };
  c.onpointerup = c.onpointercancel = () => (on = 0);
}

export const borrador = () => {
  if (!abierto) return null;
  const v = leer(abierto.spec);
  for (const c of abierto.spec.campos) if (["fotos", "archivo", "firma"].includes(c.t)) delete v[c.k];
  return { nombre: abierto.nombre, args: abierto.args, v };
};

document.addEventListener("click", e => {
  const b = e.target.closest("[data-form],[data-acc],[data-ir],[data-cerrar],[data-limpiar],[data-quitar]");
  if (!b || b.disabled) return;
  const d = b.dataset;
  if ("cerrar" in d) return cerrar();
  if ("quitar" in d) {
    const q = abierto.spec.quitar[1];
    return Promise.resolve(q()).then(r => {
      if (typeof r === "string") $("#dlg .error").textContent = r;
      else cerrar();
    });
  }
  if (d.limpiar) {
    const c = document.getElementById(d.limpiar);
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
    delete c.dataset.usado;
    return;
  }
  if (d.ir) {
    location.hash = d.ir;
    return;
  }
  const args = d.args ? d.args.split("|") : [];
  if (d.form) {
    if (d.perm && !exige(d.perm)) return;
    return abrir(d.form, args);
  }
  if (d.acc) {
    if (d.perm && !exige(d.perm)) return;
    Promise.resolve(A[d.acc](...args, b)).catch(er => {
      console.error(er);
      aviso(er.message || "No se pudo completar", 1);
    });
  }
});

document.addEventListener(
  "cancel",
  e => {
    if (e.target.id === "dlg") {
      e.preventDefault();
      cerrar();
    }
  },
  true
);
