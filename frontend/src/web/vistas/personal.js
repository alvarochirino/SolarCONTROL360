/**
 * Pantalla · personal.
 */
import { L, S } from "../../base/estado.js";
import { esc } from "../../base/formato.js";
import { acc, boton, pil, sec, tabla, vac, venc } from "../componentes.js";
import { V } from "../registroVistas.js";

V.personal = () =>
  sec(
    "Personal autorizado",
    tabla(
      ["Persona", "Altura", "Eléctrico", "Contacto", ""],
      L("personal")
        .sort((a, b) => a.nombre.localeCompare(b.nombre))
        .map(p => [
          `<b>${esc(p.nombre)}</b>${p.activo === "No" ? " " + pil("No autorizado") : ""}<br><small>${esc([p.cargo, p.especialidad, p.empresa].filter(Boolean).join(" · "))}</small>`,
          venc(p.capAltura, p.venceAltura),
          venc(p.capElec, p.venceElec),
          esc(p.telefono),
          boton("Editar", "persona", [p.id], "chico", "personal") +
            (S.owner && p.tieneCI ? acc("Ver CI", "verci", [p.id], "chico") : ""),
        ]),
      "stack"
    ) || vac("Sin personal registrado."),
    boton("Registrar persona", "persona", [], "pri", "personal"),
    "Quien no tiene capacitación vigente no puede figurar en un trabajo autorizado."
  );
