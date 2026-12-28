/** Sólo para probar la app en el navegador de una computadora. En el teléfono se usa archivos.js. */
import { nid } from "./formato.js";

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const leer = b =>
  new Promise(ok => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.readAsDataURL(b);
  });
export async function preparar(a) {
  const b = await (await fetch(a.uri)).blob(),
    pdf = /pdf/.test(b.type),
    id = nid(pdf ? "DOC" : "FOT"),
    local = await leer(b);
  return {
    id,
    pdf,
    local,
    mini: pdf ? "" : local,
    tam: b.size,
    mime: b.type || "image/jpeg",
    nombre: a.fileName || a.name || id,
    sha256: hex(await crypto.subtle.digest("SHA-256", await b.arrayBuffer())),
  };
}
export const huella = async t => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
export const archivos = { existe: async uri => !!uri, limpiar: async () => {} };
export async function enviarArchivo(uri, url, headers) {
  const r = await fetch(url, { method: "POST", headers, body: await (await fetch(uri)).blob() });
  return { estado: r.status, d: await r.json().catch(() => null) };
}
