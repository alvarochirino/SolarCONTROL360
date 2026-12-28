/**
 * Expediente · computo.
 */
import { O } from "../../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { S } from "../../base/estado.js";
import { bs, esc, f10, num } from "../../base/formato.js";
import { quien } from "../../base/usuarios.js";
import { acc, boton, pil, sec, tabla, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.computo = x => {
  const p = x.p,
    c = O.comp(p.id),
    ls = O.lineas(p.id),
    pr = O.presup(p.id, ls),
    f = O.fuentesDe(p.id),
    ver = N.verificar(f.D, O.cfg()),
    ap = c.aprobado,
    q = S.filtro.comp || "req",
    vis = l =>
      q === "todo" ||
      (q === "req" ? l.req > 0 || l.error : q === "falta" ? l.falta > 0 && l.cat !== "MO" : l.sinPrecio || l.sinSustento);
  return (
    sec(
      "Diseño definitivo",
      `<p>${c.diseno ? `<span class="ok-t">Aprobado por ${esc(c.diseno.nombre)}, registro ${esc(c.diseno.registro)}, el ${f10(c.diseno.fecha)}.</span>` : "Sin aprobar."} ${f.faltan.length ? `Faltan ${f.faltan.length} datos: ${f.faltan.map(k => esc(T.VARS.find(v => v[0] === k)[1])).join(", ")}.` : ""}</p>${
        ver.length
          ? tabla(
              ["Comprobación preliminar", "Resultado", "Criterio", ""],
              ver.map(v => [esc(v.n), `${num(v.x)} ${v.u}`, esc(v.crit), pil(v.ok ? "Dentro" : "Revisar", v.ok ? "ok" : "at")])
            )
          : ""
      }`,
      ap
        ? ""
        : boton("Editar diseño", "diseno", [p.id], "", "computo") +
            (c.diseno ? "" : boton("Aprobar diseño", "aprobardiseno", [p.id], "pri", "diseno"))
    ) +
    sec(
      `Cómputo de materiales, versión ${c.version || 1}`,
      `<div class="dine"><div><span>Subtotal</span><b>${bs(pr.sub)}</b></div><div><span>Impuestos y contingencia</span><b>${bs(pr.imp + pr.cont)}</b></div><div><span>Presupuesto final</span><b>${bs(pr.final)}</b></div></div><p>${ap ? `<span class="ok-t">Aprobado el ${f10(ap.fecha)} por ${esc(quien(ap.por))}.</span>` : "Borrador."} ${pr.sinPrecio ? `<b>${pr.sinPrecio} materiales sin precio.</b> ` : ""}${pr.sinSustento ? `<b>${pr.sinSustento} líneas sin sustento.</b>` : ""}</p><div class="seg">${[
        ["req", "Requeridos"],
        ["falta", "Faltantes"],
        ["rev", "Por revisar"],
        ["todo", "Todo el catálogo"],
      ]
        .map(([k, t]) => `<button data-seg="comp" data-v="${k}" aria-pressed="${q === k}">${t}</button>`)
        .join("")}</div>${
        O.categorias()
          .map(([k, n]) => {
            const r = ls.filter(l => l.cat === k && vis(l));
            return r.length
              ? `<h3>${esc(n)} <small>${bs(r.reduce((a, l) => a + l.sub, 0))}</small></h3>` +
                  tabla(
                    ["Material", "Proyecto", "Verificado", "Requerido", "Disponible", "Falta", "Precio", "Total", ""],
                    r.map(l => [
                      `<b>${esc(l.cod)}</b> ${esc(l.desc)}<br><small>${l.error ? `<b>${esc(l.error)}</b>` : esc(l.sustento || (l.req ? "Sin sustento" : ""))}${l.cambio ? `<br>+${num(l.cambio)} por orden de cambio` : ""}</small>`,
                      num(l.qP),
                      num(l.qI),
                      `<b>${num(l.req)}</b> ${esc(l.u)}`,
                      l.cat === "MO" ? "" : num(l.disp),
                      l.cat === "MO" ? "" : num(l.falta),
                      l.precio === null ? "—" : num(l.precio),
                      num(l.sub),
                      ap ? "" : boton("Ajustar", "linea", [p.id, l.cod], "chico", "computo"),
                    ]),
                    "stack comp"
                  )
              : "";
          })
          .join("") || vac("Nada que mostrar con este filtro.")
      }${
        (c.versiones || []).length
          ? `<h3>Versiones aprobadas</h3>` +
            tabla(
              ["Versión", "Fecha", "Total"],
              c.versiones.map(v => [v.v, f10(v.fecha), bs(v.total)])
            )
          : ""
      }`,
      acc("Excel, 16 hojas", "excel", [p.id]) +
        acc("PDF", "pdfmatriz", [p.id]) +
        (ap
          ? boton("Nueva versión", "nuevaversion", [p.id], "", "computo")
          : boton("Impuestos y reserva", "presupuesto", [p.id], "", "computo") +
            acc("Aprobar cómputo", "aprobarcomputo", [p.id], "pri", "aprobar_computo")),
      "Cantidad requerida = fórmula con el diseño definitivo más desperdicio. Se redondea a unidad comercial."
    )
  );
};
