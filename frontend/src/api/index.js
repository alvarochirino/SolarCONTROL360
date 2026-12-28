/** Todo lo que la aplicación le pide al servidor. Ningún otro archivo usa fetch, salvo base/archivos.js para leer una foto. */
import { conectarEventos, escuchar } from "./eventos.js";
import { cuandoPierdaSesion, pedir } from "./http.js";
import * as registros from "./registros.js";

const aBase64 = async b => {
  const u = new Uint8Array(await b.arrayBuffer());
  let s = "";
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
};

export const api = {
  registros,
  eventos: { conectar: conectarEventos, escuchar },
  sesion: {
    actual: () => pedir("GET", "/sesion").then(r => r.usuario),
    entrar: (correo, clave) => pedir("POST", "/sesion", { correo, clave }),
    salir: () => pedir("DELETE", "/sesion"),
    cambiarClave: (actual, nueva) => pedir("PUT", "/sesion/clave", { actual, nueva }),
    cuandoSePierda: cuandoPierdaSesion,
  },
  usuarios: {
    listar: () => pedir("GET", "/usuarios").then(r => r.usuarios),
    clientes: () => pedir("GET", "/usuarios/clientes").then(r => r.clientes),
    nombres: ids => pedir("GET", "/usuarios/nombres?ids=" + ids.map(encodeURIComponent).join(",")),
    crear: d => pedir("POST", "/usuarios", d),
    cambiar: (id, d) => pedir("PUT", "/usuarios/" + encodeURIComponent(id), d),
    quitarDemo: () => pedir("DELETE", "/usuarios/demo"),
  },
  archivos: {
    url: id => "/api/archivos/" + encodeURIComponent(id),
    subir: blob => pedir("POST", "/archivos", blob, { binario: true }),
    borrar: id => pedir("DELETE", "/archivos/" + encodeURIComponent(id)),
  },
  operaciones: { recepcion: d => pedir("POST", "/operaciones/recepcion", d) },
  identidades: {
    leer: clave =>
      pedir("GET", "/identidades/" + encodeURIComponent(clave)).catch(e => (e.code === "no_existe" ? null : Promise.reject(e))),
    guardar: (clave, datos) => pedir("PUT", "/identidades/" + encodeURIComponent(clave), { datos }),
    borrar: clave => pedir("DELETE", "/identidades/" + encodeURIComponent(clave)),
  },
  portal: {
    mio: () => pedir("GET", "/portal/mio"),
    enviarMensaje: m => pedir("POST", "/portal/mensajes", m),
    publicar: (uid, datos) => pedir("PUT", "/portal/" + encodeURIComponent(uid), { datos }),
  },
  noticias: { leer: () => pedir("GET", "/noticias"), guardar: datos => pedir("PUT", "/noticias", { datos }) },
  bitacora: () => pedir("GET", "/bitacora?limite=100").then(r => r.registros),
  asistente: {
    limites: () => pedir("GET", "/asistente/limites"),
    /** Devuelve el JSON que respondió el asistente. */
    async json(texto, { images = [], webSearch, modelTier } = {}) {
      const imagenes = [];
      for (const b of images) if (b) imagenes.push({ mime: b.type, datos: await aBase64(b) });
      return (await pedir("POST", "/asistente", { texto, imagenes, buscarEnWeb: !!webSearch, complejo: modelTier === "complex" }))
        .respuesta;
    },
  },
};
