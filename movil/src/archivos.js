/** Fotos y PDF: se copian a la carpeta de la app, se reducen y se suben cuando hay señal. */
import { CryptoDigestAlgorithm, digest, digestStringAsync } from "expo-crypto";
import { Directory, File, Paths, UploadType } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { nid } from "./formato.js";

const carpeta = () => {
  const d = new Directory(Paths.document, "adjuntos");
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
};
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");

async function reducir(uri, ancho, alto, lado, compress) {
  const c = ImageManipulator.manipulate(uri);
  if (Math.max(ancho || 0, alto || 0) > lado) c.resize(ancho >= alto ? { width: lado } : { height: lado });
  return (await (await c.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress })).uri;
}
const mover = async (uri, nombre) => {
  const f = new File(carpeta(), nombre);
  await new File(uri).copy(f);
  return f.uri;
};

/** a: { uri, width, height, mimeType, fileName } de la cámara, la galería o el selector de archivos. */
export async function preparar(a) {
  const pdf = /pdf/.test(a.mimeType || ""),
    id = nid(pdf ? "DOC" : "FOT");
  const local = pdf
    ? await mover(a.uri, id + ".pdf")
    : await mover(await reducir(a.uri, a.width, a.height, 2000, 0.8), id + ".jpg"); // legible: número, fecha y monto del recibo
  const mini = pdf ? "" : await mover(await reducir(a.uri, a.width, a.height, 480, 0.7), id + "-m.jpg");
  const f = new File(local),
    bytes = await f.bytes();
  if (bytes.length > 25e6) {
    f.delete();
    throw new Error("El archivo es demasiado grande (máximo 25 MB).");
  }
  return {
    id,
    pdf,
    local,
    mini,
    tam: bytes.length,
    mime: pdf ? "application/pdf" : "image/jpeg",
    nombre: a.fileName || a.name || id + (pdf ? ".pdf" : ".jpg"),
    sha256: hex(await digest(CryptoDigestAlgorithm.SHA256, bytes)),
  };
}
export const huella = t => digestStringAsync(CryptoDigestAlgorithm.SHA256, t);

export const archivos = {
  existe: async uri => !!uri && new File(uri).exists,
  async limpiar(usadas) {
    const usados = new Set([...usadas].map(u => u.split("/").pop()));
    for (const f of carpeta().list()) if (!usados.has(f.name) && viejo(f.name)) f.delete();
  },
};
/** Se conserva lo de la última hora: puede ser de un formulario abierto. */
const viejo = nombre => {
  const t = parseInt((/^\w+-([0-9A-Z]+)[0-9A-Z]{3}/.exec(nombre) || [])[1] || "0", 36);
  return Date.now() - t > 36e5;
};

export async function enviarArchivo(uri, url, headers) {
  const r = await new File(uri).upload(url, { httpMethod: "POST", uploadType: UploadType.BINARY_CONTENT, headers });
  let d = null;
  try {
    d = JSON.parse(r.body);
  } catch {}
  return { estado: r.status, d };
}
