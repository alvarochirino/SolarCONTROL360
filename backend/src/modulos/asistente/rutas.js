/** Asistente (API de Claude). La clave queda en el servidor. Recomienda: no aprueba ni guarda nada por sí mismo. */
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { entorno } from "../../config/entorno.js";
import { ErrorApi, invalido, noPermitido } from "../../config/errores.js";
import { puede } from "../../middleware/sesion.js";

export const rutasAsistente = Router();
const MAX_IMAGENES = 10;
const habilitado = u => !!entorno.ia.clave && puede(u, "ia", "documentos");

rutasAsistente.get("/limites", (req, res) =>
  res.json(
    habilitado(req.usuario)
      ? { disponible: true, images: { maxCount: MAX_IMAGENES }, webSearch: puede(req.usuario, "ia") }
      : { disponible: false }
  )
);

const limite = rateLimit({
  windowMs: 3600e3,
  limit: 40,
  keyGenerator: req => req.usuario.id,
  legacyHeaders: false,
  message: { codigo: "rate_limited", mensaje: "Se alcanzó el límite de uso. Intentar más tarde." },
});

async function llamar(cuerpo) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": entorno.ia.clave, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(280000),
  }).catch(e => {
    throw new ErrorApi(502, "ia", "El asistente no respondió. " + e.message);
  });
  const d = await r.json().catch(() => ({}));
  if (r.ok) return d;
  console.error("Asistente:", r.status, d.error?.message);
  throw new ErrorApi(
    502,
    r.status === 429 ? "rate_limited" : "ia",
    r.status === 429 ? "Se alcanzó el límite de uso. Intentar más tarde." : "El asistente no está disponible en este momento."
  );
}

/** Toma el primer JSON completo de la respuesta. */
export function extraerJson(t) {
  for (const [a, z] of t.indexOf("[") >= 0 && (t.indexOf("{") < 0 || t.indexOf("[") < t.indexOf("{"))
    ? [
        ["[", "]"],
        ["{", "}"],
      ]
    : [
        ["{", "}"],
        ["[", "]"],
      ]) {
    // prettier-ignore
    const i = t.indexOf(a), f = t.lastIndexOf(z); // prettier-ignore
    if (i < 0 || f <= i) continue;
    try {
      return JSON.parse(t.slice(i, f + 1));
    } catch {}
  }
  throw new ErrorApi(502, "invalid_json", "La respuesta no fue legible. Intentar de nuevo.");
}

rutasAsistente.post("/", limite, async (req, res) => {
  if (!habilitado(req.usuario)) throw noPermitido("El asistente no está disponible para su perfil.");
  const { texto, imagenes = [], buscarEnWeb, complejo } = req.body;
  if (typeof texto !== "string" || !texto || texto.length > 200000) throw invalido("La consulta no es válida.");
  if (!Array.isArray(imagenes) || imagenes.length > MAX_IMAGENES) throw invalido("Demasiadas imágenes.");
  if (buscarEnWeb && !puede(req.usuario, "ia")) throw noPermitido();
  const cuerpo = {
    model: complejo ? entorno.ia.modeloComplejo : entorno.ia.modelo,
    max_tokens: 16000,
    messages: [
      {
        role: "user",
        content: [
          ...imagenes.map(i => ({ type: "image", source: { type: "base64", media_type: i.mime, data: i.datos } })),
          { type: "text", text: texto },
        ],
      },
    ],
    ...(buscarEnWeb ? { tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 8 }] } : {}),
  };
  let r = await llamar(cuerpo), t = ""; // prettier-ignore
  const sumar = () => (t += r.content.filter(b => b.type === "text").map(b => b.text).join("")); // prettier-ignore
  sumar();
  for (let k = 0; r.stop_reason === "pause_turn" && k < 4; k++) {
    cuerpo.messages.push({ role: "assistant", content: r.content });
    r = await llamar(cuerpo);
    sumar();
  }
  res.json({ respuesta: extraerJson(t) });
});
