/**
 * App de campo · siguiente paso de la obra.
 */
import { O } from "../enlaces.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { De } from "../base/estado.js";
import { esc } from "../base/formato.js";
import { puede } from "../base/permisos.js";
import { HC } from "./mensajes.js";

export const actual = x =>
  HC.find(
    h =>
      N.aplica(h, x.p) &&
      !["VALIDADO", "CONCLUIDO"].includes((x.hitos.get(h.n) || {}).estado) &&
      !N.bloqueosInicio(h.n, { ...x, segs: [{ fecha: x.dia, autorizado: 1, ambitos: ["A", "E"] }] }).length
  ) || null;

export const btn = (t, d, c = "") => `<button class="cb ${c}" ${d}>${t}</button>`;

export const form = (f, ...a) => `data-form="${f}" data-args="${esc(a.join("|"))}"`;

export const faltanFotos = (h, x) => h.fotos.filter(c => !x.fotos.some(f => f.cat === c && !f.anulada));

/* El siguiente paso se deduce de los registros del día */
export function paso(x) {
  const p = x.p.id,
    sg = x.segs.filter(s => s.fecha === x.dia),
    au = sg.find(s => s.autorizado),
    jr = De("jornadas", p).find(j => j.fecha === x.dia),
    h = actual(x),
    d = h && (x.hitos.get(h.n) || {});
  if (x.p.cerrado) return ["Esta obra ya está terminada", "Muchas gracias por su trabajo. Puede elegir otra obra arriba.", ""];
  if (!jr)
    return [
      "Registre su ingreso",
      "Así queda constancia de su jornada y de quiénes están en obra.",
      btn("Registrar ingreso", form("jornada", p), "pri"),
    ];
  if (!sg.length)
    return [
      "Hagamos la revisión de seguridad",
      "Son unos minutos y protegen a todo el equipo. Hágala junto con sus compañeros.",
      btn("Empezar la revisión", form("checklist", p), "pri"),
    ];
  if (!au) {
    const im = O.impedimentos(sg[0]);
    return [
      im.length ? "Falta corregir la revisión de seguridad" : "Espere la autorización, por favor",
      im.length ? im.join(". ") + "." : "La revisión está completa. El responsable de seguridad debe autorizar antes de empezar.",
      im.length
        ? btn("Corregir la revisión", form("checklist", p, sg[0].id), "pri")
        : puede("seg_autorizar")
          ? btn("Autorizar trabajo", `data-acc="autorizar" data-args="${esc(sg[0].id)}"`, "pri")
          : btn("Ver los contactos", `data-form="emergencia"`),
    ];
  }
  if (h) {
    const ff = faltanFotos(h, x);
    return [
      `${d.estado === "INICIADO" ? "Continúe" : "Puede empezar"}: ${h.nombre.toLowerCase()}`,
      d.estado === "INICIADO"
        ? ff.length
          ? "Recuerde tomar la fotografía que falta antes de terminar."
          : "Ya tiene las fotografías. Cuando termine, avísenos."
        : "Las condiciones están dadas. Trabaje con calma.",
      btn("Ir a esta etapa", `data-ir="campo-etapa-${h.n}"`, "pri"),
    ];
  }
  if (!jr.cierre)
    return [
      "Todo en orden por ahora",
      "No hay etapas para iniciar. Si terminó por hoy, cierre su jornada.",
      btn("Cerrar jornada", form("jornada", p, jr.id), "pri"),
    ];
  return ["Jornada completa", "Muchas gracias por su trabajo de hoy. Que tenga un buen descanso.", ""];
}
