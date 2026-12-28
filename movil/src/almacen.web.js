/** Sólo para probar la app en el navegador de una computadora. En el teléfono se usa almacen.js. */
const M = "sc360.m.",
  C = "sc360.c.",
  L = globalThis.localStorage;
const claves = p => Object.keys(L).filter(k => k.startsWith(p));
const poner = (k, v) => (v === null || v === undefined || v === "" ? L.removeItem(k) : L.setItem(k, JSON.stringify(v)));
export const almacen = {
  leer: async k => JSON.parse(L.getItem(M + k) || "null"),
  poner: async (k, v) => poner(M + k, v),
  listar: async p => claves(M + p).map(k => JSON.parse(L.getItem(k))),
  cola: {
    todo: async () => claves(C).map(k => JSON.parse(L.getItem(k))),
    poner: async e => poner(C + e.id, e),
    quitar: async id => L.removeItem(C + id),
  },
  secreto: { leer: async () => JSON.parse(L.getItem("sc360.s") || '""'), poner: async v => poner("sc360.s", v) },
};
