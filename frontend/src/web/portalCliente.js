/**
 * Portal del cliente.
 */
import { B, NOT } from "../enlaces.js";
import { api } from "../api/index.js";
import { $, esc, f10, fh, num } from "../base/formato.js";
import { modulo, pil, sec, tabla } from "./componentes.js";

/* ---------- portal del cliente ---------- */
export function portal(uid, dato, entrada, alEnviar) {
  document.body.classList.add("cliente");
  const m = $("#main");
  if (location.hash === "#noticias") {
    m.innerHTML = NOT.html(1);
    return;
  }
  if (!dato) {
    m.innerHTML = `<section class="bienv"><div><h1>Seguimiento de su instalación</h1><p>${uid ? "Para ver su proyecto, envíe este código a su supervisor de ARQPLAN Solar." : "Inicie sesión para ver su proyecto."}</p>${uid ? `<p class="codigo">${esc(uid)}</p><button class="b pri" data-acc="copiar" data-args="${esc(uid)}">Copiar código</button>` : ""}</div>${modulo({ p: {}, hitos: new Map(), avance: 0 })}</section>`;
    return;
  }
  const ms = (entrada && entrada.mensajes) || [];
  m.innerHTML =
    `<p class="irn"><a href="#noticias">Actualidad solar en el mundo</a></p>` +
    dato.proyectos
      .map(p => {
        const x = {
          p: { id: p.id, bateria_kwh: p.hitos.some(k => k.n === 14) ? 1 : 0 },
          avance: p.avance,
          hitos: new Map(p.hitos.map(k => [k.n, k])),
        };
        return `<section class="hero"><div class="txt"><p>${esc(p.codigo)} · ${num(p.kwp)} kWp</p><p class="cifra">${+p.avance}<small>%</small></p><p class="est">${esc(p.estado)}</p><p>${esc(p.cliente)}<br>${esc(p.direccion)}</p></div><div class="mod">${modulo(
          x,
          1
        )
          .replace(/<button/g, "<div")
          .replace(/<\/button>/g, "</div>")
          .replace(/data-form="[^"]*" data-args="[^"]*"/g, "")}</div></section>${sec(
          "Avance",
          tabla(
            ["Etapa", "Estado", "Fecha"],
            p.hitos.map(k => [
              `${k.n}. ${esc(k.nombre)}`,
              pil(
                k.estado === "VALIDADO" ? "Terminado" : k.estado === "PENDIENTE" ? "Pendiente" : "En curso",
                k.estado === "VALIDADO" ? "ok" : ""
              ),
              f10(k.fin),
            ])
          ),
          "",
          `Actualizado ${fh(dato.en)}. Supervisor: ${esc(p.supervisor || "por asignar")}`
        )}${p.fotos.length ? sec("Fotografías", `<div class="gal">${p.fotos.map(f => `<a href="/api/archivos/${esc(f.a)}" target="_blank" rel="noopener"><img loading="lazy" src="/api/archivos/${esc(f.t)}" alt="${esc(f.desc)}"><span>${esc(f.desc)}<small>${f10(f.fecha)}</small></span></a>`).join("")}</div>`) : ""}${sec(
          "Observaciones",
          (p.obs.length
            ? p.obs
                .map(
                  o =>
                    `<p>${pil(o.estado, o.estado === "Resuelta" ? "ok" : "")} ${esc(o.texto)}${o.solucion ? "<br><small>" + esc(o.solucion) + "</small>" : ""}</p>`
                )
                .join("")
            : "") +
            ms
              .filter(q => q.pid === p.id)
              .map(q => `<p><b>${fh(q.fecha)}</b> ${esc(q.texto)}</p>`)
              .join("") +
            `<form data-pid="${esc(p.id)}" class="msj"><label for="m-${esc(p.id)}">Escribir una observación al supervisor</label><textarea id="m-${esc(p.id)}" rows="3" required></textarea><div class="bots"><button class="b pri" name="t" value="OBSERVACION">Enviar observación</button>${/provisional|definitiva/i.test(p.estado) ? `<button class="b" name="t" value="CONFORMIDAD">Declarar conformidad</button>` : ""}</div><small>La conformidad por este medio no reemplaza la firma del acta.</small></form>`
        )}`;
      })
      .join("");
  m.querySelectorAll("form.msj").forEach(
    f =>
      (f.onsubmit = async e => {
        e.preventDefault();
        const t = e.submitter.value,
          a = f.querySelector("textarea"),
          tx = a.value.trim();
        if (!tx) return;
        e.submitter.disabled = true;
        try {
          alEnviar(await api.portal.enviarMensaje({ pid: f.dataset.pid, tipo: t, texto: tx }));
          a.value = "";
          B.aviso("Enviado al supervisor");
        } catch (x) {
          B.aviso(x.message + " Si no puede enviarla, avise a su supervisor por teléfono.", 1);
          e.submitter.disabled = false;
        }
      })
  );
}
