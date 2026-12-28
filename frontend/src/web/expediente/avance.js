/**
 * Expediente · avance.
 */
import { O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { esc, f10, num } from "../../base/formato.js";
import { quien } from "../../base/usuarios.js";
import { acc, barra, boton, h, minis, modulo, sec } from "../componentes.js";
import { P } from "../registroVistas.js";

P.avance = x => {
  const p = x.p,
    fe = T.HITOS.map(k => x.hitos.get(k.n)).filter(d => d && (d.inicio || d.prog)),
    a = [p.inicio, ...fe.flatMap(d => [d.prog, d.inicio])].filter(Boolean).sort()[0],
    b = [p.fin, h(), ...fe.map(d => d.fin || d.prog)].filter(Boolean).sort().pop(),
    dd = s => Date.parse(s + "T12:00") / 864e5,
    w = a && b ? Math.max(1, dd(b) - dd(a)) : 1,
    pos = s => Math.max(0, Math.min(100, ((dd(s) - dd(a)) / w) * 100));
  return (
    `<div class="dos"><div>${modulo(x, 1)}</div><div><p class="cifra osc">${x.avance}<small>%</small></p>${barra(x.avance)}<p>${esc(T.ESTADOS[x.estado - 1])}. Un hito suma completo cuando el supervisor lo valida.</p></div></div>` +
    (fe.length
      ? sec(
          "Línea de tiempo",
          `<div class="tiempo">${T.HITOS.map(k => {
            const d = x.hitos.get(k.n);
            if (!d || !(d.inicio || d.prog) || (d.estado === "PENDIENTE" && !d.prog)) return "";
            const i = d.estado !== "PENDIENTE" && d.inicio ? d.inicio : d.prog,
              z = d.fin || (d.estado === "INICIADO" ? h() : i),
              l = pos(i);
            return `<div><span>${k.n}. ${esc(k.corto)}</span><span class="pista"><i class="${esc((d.estado || "").toLowerCase())}" style="left:${Math.min(98.5, l)}%;width:${Math.max(1.5, pos(z) - l)}%"></i>${d.prog ? `<u style="left:${Math.min(99.6, pos(d.prog))}%" title="Programado ${f10(d.prog)}"></u>` : ""}</span></div>`;
          }).join("")}<p><span>${f10(a)}</span><span>${f10(b)}</span></p></div>`,
          "",
          "La marca vertical indica la fecha programada."
        )
      : "") +
    sec(
      "Hitos",
      `<ol class="hitos">${T.HITOS.map(k => {
        if (!N.aplica(k, p))
          return `<li class="na"><b>${k.n}</b><div><strong>${esc(k.nombre)}</strong><small>No corresponde: sin baterías</small></div></li>`;
        const d = x.hitos.get(k.n) || {},
          e = d.estado || "PENDIENTE",
          bl = e === "VALIDADO" ? [] : e === "PENDIENTE" ? N.bloqueosInicio(k.n, x) : N.bloqueosCierre(k.n, x);
        return `<li class="${e.toLowerCase()}"><b>${k.n}</b><div><strong>${esc(k.nombre)}</strong><small>${e[0] + e.slice(1).toLowerCase()}${d.pct && e === "INICIADO" ? ` ${num(d.pct)} %` : ""}${d.responsable ? " · " + esc(d.responsable) : ""}${d.fin ? " · " + f10(d.fin) : d.prog ? " · programado " + f10(d.prog) : ""}${d.validado ? ` · validó ${esc(quien(d.validado.por))}` : ""}</small>${bl.length ? `<details><summary>${e === "PENDIENTE" ? "Para iniciar" : "Para validar"} falta${bl.length > 1 ? `n ${bl.length} condiciones` : " 1 condición"}</summary><ul>${bl.map(q => `<li>${esc(q)}</li>`).join("")}</ul></details>` : ""}${minis(p.id, O.hid(p.id, k.n))}</div><span class="bots">${boton(e === "VALIDADO" ? "Ver" : e === "PENDIENTE" ? "Iniciar" : "Actualizar", "hito", [p.id, k.n], "chico", "hito_avance")}${e === "CONCLUIDO" ? acc("Validar", "validarhito", [p.id, k.n], "chico pri", "hito_validar") : ""}</span></li>`;
      }).join("")}</ol>`
    )
  );
};
