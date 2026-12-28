/**
 * Expediente · actas.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { L } from "../../base/estado.js";
import { esc, f10, fh } from "../../base/formato.js";
import { puede } from "../../base/permisos.js";
import { acc, boton, minis, pil, sec, tabla, vac } from "../componentes.js";
import { P } from "../registroVistas.js";

P.actas = x => {
  const p = x.p,
    ms = L("entrada")
      .filter(e => e.id === p.clienteUid && p.clienteUid)
      .flatMap(e => e.mensajes || [])
      .filter(m => m.pid === p.id);
  return (
    sec(
      "Emitir documento",
      puede("actas")
        ? `<div class="emitir">${T.ACTAS.map(([k, n]) => `<button data-form="acta" data-args="${esc(p.id)}|${k}">${n}</button>`).join("")}</div>`
        : vac("Este perfil no emite actas.")
    ) +
    sec(
      "Documentos emitidos",
      tabla(
        ["Documento", "Fecha", "Firmas", ""],
        x.actas
          .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
          .map(a => {
            const n = ["cliente", "supervisor", "tecnico"].filter(k => a.firmas[k]);
            return [
              `<b>${esc(a.titulo)}</b><br><small>${esc(a.numero)}${a.anulada ? " · ANULADO: " + esc(a.anulada.motivo) : ""}</small>`,
              `${f10(a.fecha)} ${esc(a.hora)}`,
              n.length === 3 ? pil("Completas", "ok") : pil(`${n.length} de 3`, "at"),
              acc("PDF", "pdfacta", [a.id], "chico") +
                (a.anulada
                  ? ""
                  : (n.length < 3 ? boton("Firmar", "firmar", [a.id], "chico pri") : "") +
                    boton("Anular", "anularacta", [a.id], "chico", "actas")),
            ];
          }),
        "stack"
      ) || vac("Sin documentos emitidos.")
    ) +
    sec(
      "Observaciones de entrega",
      tabla(
        ["Observación", "Responsable", "Límite", "Estado", ""],
        x.obs.map(o => [
          `${esc(o.texto)}<br><small>${esc(o.origen)}${o.solucion ? " · " + esc(o.solucion) : ""}</small>${minis(p.id, o.id)}`,
          esc(o.responsable),
          f10(o.limite),
          pil(o.estado, o.estado === "Resuelta" ? "ok" : "at"),
          boton("Seguimiento", "observacion", [p.id, o.id], "chico", "observaciones"),
        ]),
        "stack"
      ) || vac("Sin observaciones."),
      boton("Agregar observación", "observacion", [p.id], "pri", "observaciones")
    ) +
    sec(
      "Portal del cliente",
      (p.clienteUid
        ? `<p>Vinculado. El cliente ve el avance y las fotos marcadas «Mostrar al cliente».</p>`
        : `<p>Sin vincular.</p>`) +
        (ms.length
          ? `<h3>Mensajes del cliente</h3>` +
            ms
              .map(
                m =>
                  `<p><b>${fh(m.fecha)}</b> ${m.tipo === "CONFORMIDAD" ? pil("Conformidad", "ok") : ""} ${esc(m.texto)} ${m.tipo !== "CONFORMIDAD" && !x.obs.some(o => o.texto === m.texto) ? boton("Pasar a observación", "observacion", [p.id, "", m.texto.replace(/\|/g, " ")], "chico", "observaciones") : ""}</p>`
              )
              .join("")
          : ""),
      boton(p.clienteUid ? "Cambiar vínculo" : "Vincular cliente", "portal", [p.id], "", "portal") +
        (p.clienteUid ? acc("Publicar avance", "publicar", [p.id], "pri", "portal") : "")
    )
  );
};
