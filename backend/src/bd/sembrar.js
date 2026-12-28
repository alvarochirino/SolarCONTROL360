/** Contenido inicial: primer administrador, precios de referencia, noticias y, si se pide, los datos ficticios. */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { entorno, RAIZ } from "../config/entorno.js";
import { guardarArchivo } from "../modulos/archivos/almacen.js";
import { cifrar, claveDebil } from "../modulos/sesion/claves.js";
import { consulta, transaccion } from "./conexion.js";

const SEMILLAS = path.join(RAIZ, "base-de-datos/semillas");
const json = async f => JSON.parse(await fs.readFile(path.join(SEMILLAS, f), "utf8"));
export const ID_PROPIETARIO = "u_propietario"; // los registros ficticios figuran a su nombre

// Primero lo que otros necesitan: personal y proyectos.
const ORDEN = ["personal", "proyectos", "extracciones", "inspecciones", "computos", "movimientos", "compras", "equipos", "hitos", "fotos", "documentos", "jornadas", "seguridad", "loto", "incidentes", "danos", "preventivos", "cambios", "pruebas", "actas", "observaciones", "herramientas", "qrs", "gastos"]; // prettier-ignore

const insertar = (c, tabla, d) =>
  c.query(
    `INSERT INTO obra.${tabla} (id, datos, creado_por, creado_en, cambiado_por, cambiado_en) VALUES ($1, $2, $3, coalesce($4, now()), $5, coalesce($6, now())) ON CONFLICT (id) DO NOTHING`,
    [d.id, JSON.stringify(d), d.creadoPor || null, d.creadoEn || null, d.actualizadoPor || null, d.actualizadoEn || null]
  );

async function crearAdministrador() {
  if ((await consulta("SELECT 1 FROM acceso.usuarios LIMIT 1")).rowCount) return;
  const { correo, clave, nombre } = entorno.admin;
  const mal = !correo ? "Falta ADMIN_CORREO." : claveDebil(clave) && "ADMIN_CLAVE: " + claveDebil(clave);
  if (mal) throw new Error(`No se puede crear el primer administrador. ${mal}`);
  await consulta("INSERT INTO acceso.usuarios (id, correo, nombre, clave_hash, propietario) VALUES ($1, $2, $3, $4, true)", [
    ID_PROPIETARIO,
    correo,
    nombre,
    await cifrar(clave),
  ]);
  console.log("Administrador creado:", correo);
}

async function cargarBase() {
  await insertar({ query: consulta }, "config", await json("base/comercial.json"));
  await consulta("INSERT INTO obra.noticias (id, datos) VALUES ('portada', $1) ON CONFLICT DO NOTHING", [
    JSON.stringify(await json("base/noticias.json")),
  ]);
}

/** Las seis viviendas del prototipo con sus fotos. Devuelve false si ya hay proyectos. */
export async function cargarDemo() {
  if ((await consulta("SELECT 1 FROM obra.proyectos LIMIT 1")).rowCount) return false;
  const archivos = await json("demo/archivos.json"), usuarios = entorno.claveDemo ? await json("demo/usuarios.json") : []; // prettier-ignore
  if (usuarios.length && claveDebil(entorno.claveDemo)) throw new Error("DEMO_CLAVE: " + claveDebil(entorno.claveDemo));
  const clave = usuarios.length && (await cifrar(entorno.claveDemo));
  await transaccion(async c => {
    for (const [id, a] of Object.entries(archivos)) {
      const contenido = await fs.readFile(path.join(SEMILLAS, "demo/archivos", a.archivo));
      await guardarArchivo(
        { id, mime: a.mime, contenido, sha256: createHash("sha256").update(contenido).digest("hex"), usuario: ID_PROPIETARIO },
        c
      );
    }
    for (const u of usuarios)
      await c.query(
        "INSERT INTO acceso.usuarios (id, correo, nombre, clave_hash, tipo, demo) VALUES ($1, $2, $3, $4, $5, true) ON CONFLICT DO NOTHING",
        [u.id, u.correo, u.nombre, clave, u.tipo]
      );
    const cliente = usuarios.find(u => u.tipo === "CLIENTE");
    for (const t of ORDEN)
      for (const d of await json(`demo/registros/${t}.json`))
        await insertar(c, t, cliente && t === "proyectos" && d.id === cliente.proyecto ? { ...d, clienteUid: cliente.id } : d);
    for (const u of usuarios.filter(u => u.rol))
      await insertar(c, "staff", { id: u.id, rol: u.rol, persona: u.persona, proyectos: [] });
    if (cliente)
      await c.query("INSERT INTO obra.portal (usuario_id, datos) VALUES ($1, $2) ON CONFLICT DO NOTHING", [
        cliente.id,
        JSON.stringify(await json("demo/portal.json")),
      ]);
    for (const i of await json("demo/identidades.json"))
      await c.query("INSERT INTO obra.identidades (clave, datos, registrado_por) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [
        i.id,
        JSON.stringify(i),
        i.por,
      ]);
    for (const b of await json("demo/bitacora.json")) {
      const [col, id] = b.ruta.split("/");
      await c.query(
        "INSERT INTO obra.bitacora (fecha, usuario_id, rol, coleccion, registro_id, proyecto_id, cambios, motivo) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        [b.fecha, b.usuario, b.rol, col, id, b.proyecto || null, b.cambios, b.motivo]
      );
    }
  });
  return true;
}

export async function sembrar() {
  const nueva = !(await consulta("SELECT 1 FROM acceso.usuarios LIMIT 1")).rowCount;
  await crearAdministrador();
  if (!nueva) return; // sólo se siembra una base recién creada: así «Quitar demostración» es definitivo
  await cargarBase();
  if (entorno.cargarDemo && (await cargarDemo())) console.log("Datos ficticios cargados.");
}
