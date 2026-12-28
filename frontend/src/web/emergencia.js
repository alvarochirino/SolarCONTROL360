/**
 * Emergencia: teléfonos y ficha.
 */
import { O } from "../enlaces.js";
import { G } from "../base/estado.js";
import { $, esc } from "../base/formato.js";
import { A, F } from "../base/registro.js";
import { actual } from "./navegacion.js";

/* ---------- emergencia ---------- */
F.emergencia = () => {
  const p = G("proyectos", actual),
    zs = O.cfg().zonas,
    z = zs.find(q => p && q.nombre === p.zona) || zs[0];
  const n = [
    ["emergencias", "Llamar a emergencias"],
    ["bomberos", "Llamar a bomberos"],
    ["oficina", "Oficina central"],
    ["jefe", "Jefe de área"],
    ["supervisor", "Supervisor de obra"],
  ];
  const txt = p
    ? `EMERGENCIA en obra ${p.codigo}. ${p.direccion}, ${p.municipio || ""}. ${p.lat ? `https://www.google.com/maps?q=${p.lat},${p.lon}` : "Sin coordenadas."} Instalación solar ${p.tipo}, ${p.kwp || "?"} kWp${+p.bateria_kwh ? `, con baterías de ${p.bateria_kwh} kWh` : ""}. Supervisor: ${p.supervisor || "-"}. Los paneles mantienen tensión con luz.`
    : "";
  return {
    titulo: "Emergencia",
    intro: `<p>${z ? "Zona: " + esc(z.nombre) : "<b>No hay teléfonos configurados.</b> Usar el número oficial de emergencias conocido de la zona."}</p><div class="tels">${n.map(([k, t]) => (z && z[k] ? `<a href="tel:${esc(z[k].replace(/[^\d+*#]/g, ""))}"><b>${t}</b><span>${esc(z[k])}</span></a>` : `<div><b>${t}</b><span>Sin configurar</span></div>`)).join("")}</div>${z && z.hospital ? `<p><b>Centro médico:</b> ${esc(z.hospital)}</p>` : ""}${p ? `<div class="ficha"><p id="txtem">${esc(txt)}</p><div class="bots"><button type="button" class="b pri" data-acc="copiarem">Copiar para enviar</button><a class="b" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Enviar por WhatsApp</a><button type="button" class="b" data-acc="pdfemergencia" data-args="${esc(p.id)}">Ficha PDF</button></div></div>` : ""}`,
    campos: [],
  };
};

A.copiarem = () => A.copiar($("#txtem").textContent);
