/**
 * Escáner continuo de números de serie.
 */
import { B, DOCS } from "../../enlaces.js";
import { De, G, L, S } from "../../base/estado.js";
import { $, esc, nid } from "../../base/formato.js";
import { A } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";
import { hoy } from "../../servicios/fechas.js";

/* ---------- escáner continuo; si no hay cámara en vivo, lee desde una fotografía ---------- */
let lector = null;

let lista = [];

let pidE = null;

const ov = () => $("#escaner");

A.escaner = async pid => {
  if (!B.exige("equipos")) return;
  pidE = pid;
  lista = [];
  const o = ov(),
    p = G("proyectos", pid),
    u =
      De("equipos", pid)
        .filter(e => e.tipo === "Panel solar")
        .pop() || {};
  o.innerHTML = `<header><h2>Escanear equipos</h2><button class="b chico" data-acc="cerrarescaner">Cerrar</button></header><div class="vid"><video playsinline muted></video><i></i><p id="esm">Preparando la cámara…</p></div><form><div class="rej"><div class="campo"><label for="es-t">Tipo</label><select id="es-t">${["Panel solar", "Inversor", "Batería", "Medidor", "Sistema de monitoreo", "Protección"].map(t => `<option>${t}</option>`).join("")}</select></div><div class="campo"><label for="es-m">Marca</label><input id="es-m" value="${esc(u.marca || "")}"></div><div class="campo"><label for="es-o">Modelo</label><input id="es-o" value="${esc(u.modelo || p.panel || "")}"></div><div class="campo"><label for="es-s">Escribir una serie</label><input id="es-s" autocapitalize="characters" placeholder="Si el código no se lee"></div></div></form><p id="esn"></p><ul id="esl"></ul><footer><button class="b" data-acc="escfoto">Leer desde una foto</button><button class="b pri" data-acc="guardarescaner">Guardar equipos</button></footer>`;
  o.hidden = false;
  document.body.style.overflow = "hidden";
  o.querySelector("form").onsubmit = e => {
    e.preventDefault();
    const s = $("#es-s");
    if (s.value.trim()) leido(s.value.trim());
    s.value = "";
  };
  $("#es-s").onblur = () => {
    const s = $("#es-s");
    if (s.value.trim()) {
      leido(s.value.trim());
      s.value = "";
    }
  };
  verLista();
  const m = $("#esm");
  try {
    if (!navigator.mediaDevices) throw 0;
    const ZXing = await DOCS.lib("zxing");
    lector = new ZXing.BrowserMultiFormatReader(undefined, 400);
    await lector.decodeFromConstraints({ video: { facingMode: { ideal: "environment" } } }, o.querySelector("video"), r => {
      if (r && !lista.some(q => q.serie === r.getText().trim())) leido(r.getText());
    });
    if (o.hidden) return parar();
    m.textContent = "Acerque la etiqueta al recuadro, por favor";
  } catch {
    parar();
    m.textContent = "La cámara en vivo no está disponible aquí. Use «Leer desde una foto» o escriba la serie.";
    o.classList.add("sinv");
  }
};

function leido(s) {
  s = String(s).trim();
  if (!s || s.length > 80) return;
  const m = $("#esm");
  if (lista.some(q => q.serie === s)) {
    m.textContent = "Ese código ya está en la lista";
    return;
  }
  const e = L("equipos").find(q => q.serie === s);
  if (e) {
    m.textContent = `Ya registrado en ${(G("proyectos", e.proyectoId) || {}).codigo || "otra obra"}: ${s}`;
    return;
  }
  lista.unshift({ serie: s, tipo: $("#es-t").value });
  m.textContent = "Leído: " + s;
  try {
    navigator.vibrate && navigator.vibrate(60);
  } catch {}
  verLista();
}

function verLista() {
  $("#esn").textContent = lista.length
    ? `${lista.length} en la lista. Revise los números antes de guardar.`
    : "Todavía no leyó ningún código.";
  $("#esl").innerHTML = lista
    .map(
      (q, i) =>
        `<li><span><b>${esc(q.serie)}</b><small>${esc(q.tipo)}</small></span><button class="b chico" data-acc="quitaresc" data-args="${i}">Quitar</button></li>`
    )
    .join("");
}

A.quitaresc = i => {
  lista.splice(+i, 1);
  verLista();
};

const parar = () => {
  try {
    lector && lector.reset();
  } catch {}
  lector = null;
};

A.cerrarescaner = () => {
  if (lista.length && !ov().dataset.seguro) {
    ov().dataset.seguro = 1;
    $("#esm").textContent = "Hay códigos sin guardar. Toque Cerrar otra vez para descartarlos.";
    $("#esn").textContent = "Hay códigos sin guardar. Toque Cerrar otra vez para descartarlos.";
    return;
  }
  parar();
  delete ov().dataset.seguro;
  ov().hidden = true;
  ov().innerHTML = "";
  document.body.style.overflow = "";
};

A.escfoto = () => {
  const i = document.createElement("input");
  i.type = "file";
  i.accept = "image/*";
  i.multiple = true;
  i.onchange = async () => {
    let n = 0;
    for (const f of i.files) {
      const t = await DOCS.codigo(f);
      if (t) {
        leido(t);
        n++;
      }
    }
    if (n < i.files.length)
      $("#esm").textContent = `No pudimos leer ${i.files.length - n} foto(s). Pruebe más cerca y sin reflejos, por favor.`;
  };
  i.click();
};

A.guardarescaner = async () => {
  const s = $("#es-s");
  if (s.value.trim()) {
    leido(s.value.trim());
    s.value = "";
  }
  if (!lista.length) return B.aviso("Lea al menos un código, por favor.", 1);
  const ma = $("#es-m").value.trim(),
    mo = $("#es-o").value.trim();
  if (!ma || !mo) return B.aviso("Complete la marca y el modelo, por favor.", 1);
  const n = lista.length;
  for (const q of [...lista].reverse())
    await guardar("equipos", {
      id: nid("EQP"),
      proyectoId: pidE,
      tipo: q.tipo,
      marca: ma,
      modelo: mo,
      serie: q.serie,
      estado: "Recibido",
      fechaRec: hoy(),
      historial: [{ f: hoy(), t: "Registrado en campo", por: S.uid }],
    });
  lista = [];
  A.cerrarescaner();
  B.aviso(`${n} equipo${n > 1 ? "s" : ""} guardado${n > 1 ? "s" : ""}. Muchas gracias.`);
};
