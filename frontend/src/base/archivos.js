/**
 * Fotografías y documentos: EXIF, huella, miniatura y subida.
 */
import { api } from "../api/index.js";
import { L, S } from "./estado.js";
import { nid } from "./formato.js";
import { local } from "./memoriaLocal.js";
import { guardar, iguales } from "./sincronizacion.js";

/* ---------- fotografías y documentos ---------- */
export async function sha(blob) {
  const h = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function exif(blob) {
  // fecha y coordenadas que la cámara guardó dentro del JPEG
  try {
    const v = new DataView(await blob.slice(0, 262144).arrayBuffer());
    if (v.getUint16(0) !== 0xffd8) return {};
    let o = 2;
    while (o < v.byteLength - 4) {
      const m = v.getUint16(o);
      if (m === 0xffe1 && v.getUint32(o + 4) === 0x45786966) break;
      if ((m & 0xff00) !== 0xff00) return {};
      o += 2 + v.getUint16(o + 2);
    }
    const b = o + 10;
    if (b + 8 > v.byteLength) return {};
    const le = v.getUint16(b) === 0x4949,
      u16 = p => v.getUint16(b + p, le),
      u32 = p => v.getUint32(b + p, le);
    const ifd = p => {
      const r = {};
      for (let i = 0, n = u16(p); i < n; i++) {
        const e = p + 2 + i * 12;
        r[u16(e)] = { n: u32(e + 4), e: e + 8 };
      }
      return r;
    };
    const txt = x => {
      const p = x.n > 4 ? u32(x.e) : x.e;
      let s = "";
      for (let i = 0; i < x.n - 1; i++) s += String.fromCharCode(v.getUint8(b + p + i));
      return s;
    };
    const gra = x => {
      const p = u32(x.e),
        q = i => u32(p + i * 8) / (u32(p + i * 8 + 4) || 1);
      return q(0) + q(1) / 60 + q(2) / 3600;
    };
    const a = ifd(u32(4)),
      r = {};
    if (a[0x8769]) {
      const s = ifd(u32(a[0x8769].e));
      if (s[0x9003]) {
        const t = txt(s[0x9003]);
        if (/^\d{4}:\d\d:\d\d \d\d:\d\d/.test(t)) r.fecha = t.slice(0, 10).replace(/:/g, "-") + "T" + t.slice(11, 19);
      }
    }
    if (a[0x8825]) {
      const g = ifd(u32(a[0x8825].e));
      if (g[2] && g[4]) {
        const la = gra(g[2]) * (txt(g[1]) === "S" ? -1 : 1),
          lo = gra(g[4]) * (txt(g[3]) === "W" ? -1 : 1);
        if (la || lo) {
          r.lat = +la.toFixed(6);
          r.lon = +lo.toFixed(6);
        }
      }
    }
    return r;
  } catch {
    return {};
  }
}

export async function miniatura(blob, lado = 480) {
  try {
    const u = URL.createObjectURL(blob),
      im = new Image();
    await new Promise((ok, no) => {
      im.onload = ok;
      im.onerror = no;
      im.src = u;
    });
    const k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)),
      c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.naturalWidth * k));
    c.height = Math.max(1, Math.round(im.naturalHeight * k));
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(u);
    return await new Promise(r => c.toBlob(r, "image/jpeg", 0.75));
  } catch {
    return null;
  }
}

export async function agregarArchivo(col, archivo, datos) {
  const esFoto = col === "fotos",
    id = nid(esFoto ? "FOT" : "DOC"),
    ex = esFoto ? await exif(archivo) : {},
    h = await sha(archivo);
  const rep = L(col).find(x => x.sha256 === h && x.proyectoId === datos.proyectoId && x.ref === datos.ref && !x.anulada);
  if (rep) return rep;
  const mini = esFoto ? await miniatura(archivo) : null;
  await local("archivos", "put", id, { blob: archivo, mini });
  return guardar(col, {
    id,
    localId: id,
    ...datos,
    nombre: archivo.name || "captura.jpg",
    mime: archivo.type,
    tam: archivo.size,
    sha256: h,
    fecha: ex.fecha || new Date().toISOString(),
    fechaOrigen: ex.fecha ? "Cámara" : "Momento de carga",
    lat: ex.lat ?? null,
    lon: ex.lon ?? null,
    assetId: null,
    thumbId: null,
  });
}

export async function subirArchivo(doc) {
  const a = await local("archivos", "get", doc.localId);
  if (!a) {
    return { ...doc, assetId: "", perdido: true };
  }
  const ig = doc.sha256 && iguales.get(doc.sha256);
  if (ig) return { ...doc, ...ig };
  const r = await api.archivos.subir(a.blob);
  let t = null;
  if (a.mini) t = await api.archivos.subir(a.mini).catch(() => null);
  if (doc.sha256) iguales.set(doc.sha256, { assetId: r.id, thumbId: t ? t.id : null });
  return { ...doc, assetId: r.id, thumbId: t ? t.id : null };
}

export const url = (d, mini) => (d.assetId ? api.archivos.url((mini && d.thumbId) || d.assetId) : S.urls[d.id] || "");

export async function cargarLocales() {
  for (const e of document.querySelectorAll("img[data-local]")) {
    const id = e.dataset.local;
    delete e.dataset.local;
    if (!S.urls[id]) {
      const a = await local("archivos", "get", id).catch(() => null);
      if (a) S.urls[id] = URL.createObjectURL(a.mini || a.blob);
    }
    if (S.urls[id]) e.src = S.urls[id];
    else e.alt = "Pendiente de envío desde otro dispositivo";
  }
}

export async function blobDe(d) {
  if (d.assetId) {
    const r = await fetch(api.archivos.url(d.assetId));
    if (!r.ok) throw new Error("no se pudo leer el archivo");
    return r.blob();
  }
  const a = await local("archivos", "get", d.localId);
  if (!a) throw new Error("el archivo está en otro dispositivo");
  return a.blob;
}

export const subirFotos = async (fs, datos) => {
  const r = [];
  for (const f of fs || []) r.push((await agregarArchivo("fotos", f, datos)).id);
  return r;
};
