/** Memoria del teléfono: SQLite para datos y cola; el identificador de sesión va cifrado en SecureStore. */
import * as SecureStore from "expo-secure-store";
import { openDatabaseAsync } from "expo-sqlite";

let bd;
const abrir = () =>
  (bd ||= (async () => {
    const b = await openDatabaseAsync("sc360.db");
    await b.execAsync(`PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS memoria (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS cola (id TEXT PRIMARY KEY, valor TEXT NOT NULL);`);
    return b;
  })());

export const almacen = {
  async leer(k) {
    const f = await (await abrir()).getFirstAsync("SELECT valor FROM memoria WHERE clave = ?", k);
    return f ? JSON.parse(f.valor) : null;
  },
  async poner(k, v) {
    const b = await abrir();
    if (v === null || v === undefined) await b.runAsync("DELETE FROM memoria WHERE clave = ?", k);
    else await b.runAsync("INSERT OR REPLACE INTO memoria (clave, valor) VALUES (?, ?)", k, JSON.stringify(v));
  },
  async listar(prefijo) {
    const l = await (
      await abrir()
    ).getAllAsync("SELECT valor FROM memoria WHERE substr(clave, 1, ?) = ?", prefijo.length, prefijo);
    return l.map(f => JSON.parse(f.valor));
  },
  cola: {
    todo: async () => (await (await abrir()).getAllAsync("SELECT valor FROM cola")).map(f => JSON.parse(f.valor)),
    poner: async e => (await abrir()).runAsync("INSERT OR REPLACE INTO cola (id, valor) VALUES (?, ?)", e.id, JSON.stringify(e)),
    quitar: async id => (await abrir()).runAsync("DELETE FROM cola WHERE id = ?", id),
  },
  secreto: {
    leer: () => SecureStore.getItemAsync("sesion"),
    poner: v => (v ? SecureStore.setItemAsync("sesion", v) : SecureStore.deleteItemAsync("sesion")),
  },
};
