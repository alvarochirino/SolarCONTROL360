/**
 * Datos y cola de envío. Todo se guarda primero en el teléfono y después viaja al servidor, en el mismo orden.
 * No conoce React ni Expo: recibe «almacen», «api» y «archivos», así se puede probar en una computadora.
 *
 * Envío: { id, n, usuario, tipo, col, datos, compraId, recepcion, motivo, titulo, editar, v, usa, error }
 *   tipo   archivo | registro | gasto | recepcion
 *   editar pantalla para corregirlo si el servidor lo rechaza; «v» es lo que estaba escrito en ella
 *   usa    otros registros que necesita: si uno de ellos está rechazado, espera
 */
import { aplicarRecepcion } from "@sc360/compartido/recepcion.js";
import { DATOS } from "@sc360/compartido/datos.js";
import { hoy } from "./formato.js";

const VACIA = {
  usuario: {},
  general: { compraDirecta: 0 },
  proyectos: [],
  compras: [],
  equipos: [],
  gastos: [],
  qrs: [],
  pedidos: [],
  fotos: [],
  documentos: [],
  personal: [],
  materiales: [],
  habilitaciones: null,
  beneficios: [],
  al: "",
};

/** Entran el administrador y los perfiles que reciben, piden y compran material en obra. */
export const usaLaApp = rol => {
  const p = (DATOS.ROLES[rol] || ["", ""])[1].split(" ");
  return p[0] === "*" || ["recepcion", "pedido", "gasto"].every(x => p.includes(x));
};

export const claveDe = e => (e.tipo === "recepcion" ? "recepciones/" + e.recepcion.id : `${e.col}/${e.datos.id}`);

const poner = (l, d) => {
  const i = l.findIndex(x => x.id === d.id);
  return i < 0 ? [...l, d] : l.map((x, k) => (k === i ? { ...x, ...d } : x));
};

/** Cómo quedan los datos con un envío ya hecho. */
export function aplicar(v, e) {
  if (e.tipo === "recepcion") {
    const c = v.compras.find(x => x.id === e.compraId);
    if (!c || (c.recepciones || []).some(r => r.id === e.recepcion.id)) return v;
    try {
      const n = aplicarRecepcion(c, e.recepcion, { usuario: e.usuario, dia: hoy() });
      return { ...v, compras: poner(v.compras, n.compra), equipos: n.equipos.reduce(poner, v.equipos) };
    } catch {
      return v; // otra persona ya registró esa parte: lo dirá el servidor
    }
  }
  const col = e.col;
  if (!v[col]) return v;
  const autor = { creadoPor: e.usuario, creadoEn: new Date(e.n).toISOString() },
    previo = v[col].find(x => x.id === e.datos.id);
  let l = v[col];
  if (col === "qrs" && e.datos.pred) l = l.map(q => (q.proyectoId === e.datos.proyectoId ? { ...q, pred: false } : q));
  return { ...v, [col]: poner(l, previo ? e.datos : { ...autor, ...e.datos }) };
}

export function crearMotor({ almacen, api, archivos, espera = 30000 }) {
  let S = {
    listo: false,
    servidor: "",
    usuario: null,
    obra: "",
    base: VACIA,
    cola: [],
    enviando: false,
    sinRed: false,
    aviso: "",
    sesion: "",
  };
  let token = "",
    vista = VACIA,
    corriendo = null,
    otra = false,
    reloj = null,
    ultimo = 0;
  const oyentes = new Set();

  const bloqueados = () => {
    const mal = new Set(),
      r = new Set();
    for (const e of S.cola) {
      const k = claveDe(e);
      if (e.error || mal.has(k) || (e.usa || []).some(u => mal.has(u))) {
        mal.add(k);
        r.add(e.id);
      }
    }
    return r;
  };
  const cambiar = p => {
    S = { ...S, ...p };
    if ("cola" in p) S.cola = [...S.cola].sort((a, b) => a.n - b.n);
    if ("base" in p || "cola" in p) {
      const no = bloqueados();
      vista = S.cola.filter(e => !no.has(e.id)).reduce(aplicar, S.base);
    }
    oyentes.forEach(f => f());
  };
  const ponerEnCola = async e => {
    await almacen.cola.poner(e);
    const i = S.cola.findIndex(x => x.id === e.id);
    cambiar({ cola: i < 0 ? [...S.cola, e] : S.cola.map(x => (x.id === e.id ? e : x)) });
  };
  const sacar = async ids => {
    for (const id of ids) await almacen.cola.quitar(id);
    cambiar({ cola: S.cola.filter(e => !ids.includes(e.id)) });
  };

  async function enviar(e) {
    if (e.tipo === "recepcion")
      return api.pedir("POST", "/operaciones/recepcion", { compraId: e.compraId, recepcion: e.recepcion });
    if (e.tipo === "gasto") return api.pedir("POST", "/operaciones/gasto", { datos: e.datos, motivo: e.motivo });
    if (e.tipo === "archivo" && !e.datos.assetId) {
      const { local, mini, ...d } = e.datos;
      if (!(await archivos.existe(local)))
        throw Object.assign(new Error("La foto ya no está en el teléfono."), { definitivo: true });
      const r = await api.subir(local, d.mime);
      const t = mini && (await archivos.existe(mini)) ? await api.subir(mini, "image/jpeg").catch(() => null) : null;
      e = { ...e, datos: { ...e.datos, assetId: r.id, thumbId: t ? t.id : null } };
      await ponerEnCola(e); // si se corta aquí, no se vuelve a subir
    }
    const { local: _l, mini: _m, ...datos } = e.datos;
    return api.pedir("PUT", `/registros/${e.col}/${encodeURIComponent(datos.id)}`, { datos, motivo: e.motivo });
  }

  async function vaciar() {
    for (;;) {
      const no = bloqueados(),
        e = S.cola.find(x => !no.has(x.id));
      if (!e) return;
      try {
        await enviar(e);
      } catch (x) {
        if (!x.definitivo) throw x;
        await ponerEnCola({ ...S.cola.find(y => y.id === e.id), error: x.message });
        cambiar({ aviso: `No se guardó: ${x.message}` });
        continue;
      }
      const hecho = S.cola.find(y => y.id === e.id) || e;
      await almacen.cola.quitar(e.id);
      cambiar({ base: aplicar(S.base, hecho), cola: S.cola.filter(y => y.id !== e.id) });
    }
  }

  /** Envía lo pendiente y trae lo nuevo. Si ya está trabajando, repite al terminar. */
  function sincronizar() {
    if (!token || S.sesion) return Promise.resolve();
    if (corriendo) {
      otra = true;
      return corriendo;
    }
    clearTimeout(reloj);
    cambiar({ enviando: true });
    corriendo = (async () => {
      try {
        do {
          otra = false;
          await vaciar();
          const base = { ...VACIA, ...(await api.pedir("GET", "/movil/datos")) };
          await almacen.poner("base|" + S.usuario.id, base);
          cambiar({
            base,
            sinRed: false,
            obra: base.proyectos.some(p => p.id === S.obra) ? S.obra : (base.proyectos[0] || {}).id || "",
          });
          await limpiar();
        } while (otra);
      } catch (e) {
        if (e.code === "sin_sesion" || e.code === "debe_cambiar") cambiar({ sesion: e.code });
        else cambiar({ sinRed: e.code === "sin_red", ...(e.code === "sin_red" ? {} : { aviso: e.message }) });
      }
      corriendo = null;
      cambiar({ enviando: false });
      if (otra && !S.sesion) return sincronizar(); // la pidieron mientras fallaba: por ejemplo, volvió la señal
      if (espera && S.cola.length > bloqueados().size && !S.sesion) reloj = setTimeout(sincronizar, espera);
    })();
    return corriendo;
  }

  /** Borra del teléfono las fotos que ya se enviaron y no están en un borrador. */
  async function limpiar() {
    const usadas = new Set();
    for (const e of await almacen.cola.todo())
      if (e.tipo === "archivo") [e.datos.local, e.datos.mini].forEach(u => u && usadas.add(u));
    for (const b of await almacen.listar("borrador|"))
      for (const f of b.fotos || []) [f.local, f.mini].forEach(u => u && usadas.add(u));
    await archivos.limpiar(usadas);
  }

  async function abrirSesion(usuario) {
    const base = { ...VACIA, ...((await almacen.leer("base|" + usuario.id)) || {}) },
      cola = (await almacen.cola.todo()).filter(e => e.usuario === usuario.id).sort((a, b) => a.n - b.n);
    ultimo = Math.ceil(Math.max(0, ...cola.map(e => e.n)));
    cambiar({
      usuario,
      base,
      cola,
      obra: (await almacen.leer("obra|" + usuario.id)) || (base.proyectos[0] || {}).id || "",
      sesion: "",
    });
  }

  return {
    leer: () => S,
    vista: () => vista,
    suscribir: f => (oyentes.add(f), () => oyentes.delete(f)),
    detenidos: bloqueados,
    sincronizar,

    async iniciar(servidorInicial = "") {
      const s = (await almacen.leer("sesion")) || {};
      token = (await almacen.secreto.leer()) || "";
      api.usar({ servidor: s.servidor || servidorInicial, token });
      cambiar({ servidor: s.servidor || servidorInicial });
      if (token && s.usuario) await abrirSesion(s.usuario);
      else token = "";
      cambiar({ listo: true });
      sincronizar();
    },

    async entrar(servidor, correo, clave) {
      api.usar({ servidor, token: "" });
      const t = (await api.pedir("POST", "/sesion", { correo, clave })).token;
      api.usar({ servidor, token: t });
      const { usuario } = await api.pedir("GET", "/sesion");
      const cliente = !usuario || usuario.tipo !== "EQUIPO";
      if (cliente || !usaLaApp(usuario.rol)) {
        await api.pedir("DELETE", "/sesion").catch(() => {});
        throw new Error(
          cliente
            ? "Esta app es para el personal de obra. Los clientes entran por la página web."
            : "Su perfil trabaja en la consola web. Si también necesita la app, pídalo al administrador."
        );
      }
      token = t;
      await almacen.secreto.poner(t);
      const u = { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol };
      await almacen.poner("sesion", { servidor, usuario: u });
      await abrirSesion(u);
      cambiar({ servidor, sesion: usuario.debeCambiar ? "debe_cambiar" : "" });
      await sincronizar();
    },

    async cambiarClave(actual, nueva) {
      await api.pedir("PUT", "/sesion/clave", { actual, nueva });
      cambiar({ sesion: "" });
      sincronizar();
    },

    /** Lo pendiente queda en el teléfono y se envía cuando la misma persona vuelva a entrar. */
    async salir() {
      clearTimeout(reloj);
      const t = token;
      token = "";
      if (corriendo) await corriendo.catch(() => {});
      if (t) await api.pedir("DELETE", "/sesion").catch(() => {});
      await almacen.secreto.poner("");
      await almacen.poner("sesion", { servidor: S.servidor });
      if (S.usuario) await almacen.poner("base|" + S.usuario.id, null);
      api.usar({ servidor: S.servidor, token: "" });
      cambiar({ usuario: null, base: VACIA, cola: [], sesion: "", sinRed: false, obra: "" });
    },

    async elegirObra(id) {
      cambiar({ obra: id });
      await almacen.poner("obra|" + S.usuario.id, id);
    },

    /** Agrega envíos en orden. Si corrigen algo que el servidor había rechazado, ocupan su lugar. */
    async guardar(...envios) {
      cambiar({ aviso: "" });
      const nuevas = new Set(envios.filter(e => e.tipo !== "archivo").map(claveDe)),
        viejos = S.cola.filter(e => nuevas.has(claveDe(e)) && bloqueados().has(e.id));
      await sacar(viejos.map(e => e.id));
      let turno = viejos.length ? viejos[0].n : 0;
      for (const e of envios) {
        if (viejos.length)
          turno += 0.001; // lo que dependía de él sigue después
        else turno = ultimo = Math.max(Date.now(), ultimo + 1);
        await ponerEnCola({ ...e, id: String(turno), n: turno, usuario: S.usuario.id, error: "" });
      }
      sincronizar();
    },

    /** Quita un envío rechazado, y lo que se había hecho encima de él. */
    async descartar(id) {
      const e = S.cola.find(x => x.id === id);
      if (!e) return;
      const k = claveDe(e);
      await sacar(S.cola.filter(x => x.id === id || (x.n > e.n && claveDe(x) === k)).map(x => x.id));
      sincronizar();
    },
    async reintentar(id) {
      const e = S.cola.find(x => x.id === id);
      if (e) await ponerEnCola({ ...e, error: "" });
      return sincronizar();
    },
    avisoVisto: () => cambiar({ aviso: "" }),
    avisar: t => cambiar({ aviso: t }),

    borrador: {
      leer: k => almacen.leer(`borrador|${S.usuario.id}|${k}`),
      poner: (k, v) => almacen.poner(`borrador|${S.usuario.id}|${k}`, v),
    },
  };
}
