/**
 * Pantalla · catalogo.
 */
import { O } from "../../enlaces.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { S } from "../../base/estado.js";
import { bs, esc, num } from "../../base/formato.js";
import { boton, pil, sec, tabla } from "../componentes.js";
import { V } from "../registroVistas.js";

V.catalogo = () => {
  const q = (S.filtro.cat || "").toLowerCase(),
    m = O.catalogo(1).filter(x => !q || (x.cod + x.desc + x.cat).toLowerCase().includes(q));
  return sec(
    "Catálogo técnico",
    `<div class="filtros"><label>Buscar<input id="fl-cat" data-filtro="cat" value="${esc(S.filtro.cat || "")}"></label></div>` +
      O.categorias()
        .map(([k, n]) => {
          const r = m.filter(x => x.cat === k);
          return r.length
            ? `<h3>${esc(n)}</h3>` +
                tabla(
                  ["Material", "Fórmula", "Desperdicio", "Precio", ""],
                  r.map(x => [
                    `<b>${esc(x.cod)}</b> ${esc(x.desc)}${x.inactivo ? " " + pil("Inactivo") : ""}<br><small>${esc([x.spec, x.proveedor].filter(Boolean).join(" · "))}</small>`,
                    x.formula ? `<code>${esc(x.formula)}</code>` : "Manual",
                    `${num(x.desp)} %`,
                    N.vacio(x.precio) ? "Sin precio" : bs(x.precio),
                    boton("Editar", "material", [x.cod], "chico", "catalogo"),
                  ]),
                  "stack cat"
                )
            : "";
        })
        .join(""),
    boton("Nueva categoría", "categoria", [], "", "config") + boton("Nuevo material", "material", [], "pri", "catalogo"),
    "Fórmulas ajustadas a la lista estándar UAGRM (30 paneles, 15 kW trifásico). Son editables y debe revisarlas el director técnico."
  );
};
