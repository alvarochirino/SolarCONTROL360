/**
 * Expediente · equipos.
 */
import { O } from "../../enlaces.js";
import { De } from "../../base/estado.js";
import { esc, num } from "../../base/formato.js";
import { acc, boton, minis, pil, sec, tabla, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.equipos = x => {
  const e = De("equipos", x.p.id),
    D = O.fuentesDe(x.p.id).D,
    np = e.filter(q => q.tipo === "Panel solar").length;
  return sec(
    "Equipos y números de serie",
    `<p>${np} de ${num(D.n_pan)} paneles con serie registrada.</p>` +
      (tabla(
        ["Equipo", "Serie", "Garantía", "Estado", ""],
        e.map(q => [
          `<b>${esc(q.tipo)}</b><br>${esc(q.marca)} ${esc(q.modelo)}`,
          `<code>${esc(q.serie)}</code>${minis(x.p.id, q.id)}`,
          q.garantia ? num(q.garantia) + " meses" : "—",
          pil(q.estado, q.estado === "Instalado" ? "ok" : q.estado === "Dañado" ? "mal" : ""),
          boton("Abrir", "equipo", [x.p.id, q.id], "chico", "equipos"),
        ]),
        "stack"
      ) || vac("Las series se cargan en la recepción o escaneando la placa.")),
    acc("Escanear código", "escanear", [x.p.id], "", "equipos") + boton("Registrar equipo", "equipo", [x.p.id], "pri", "equipos")
  );
};
