/**
 * Memoria del dispositivo (IndexedDB): cola de envío y archivos pendientes.
 */

/* ---------- memoria del dispositivo (IndexedDB) ---------- */
let idbP = null;

const mem = { salida: new Map(), archivos: new Map() };

const idb = () =>
  idbP ||
  (idbP = new Promise(ok => {
    try {
      const r = indexedDB.open("solarcontrol360", 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore("salida");
        r.result.createObjectStore("archivos");
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    } catch {
      ok(null);
    }
  }));

export async function local(alm, op, k, v) {
  const d = await idb();
  if (!d) {
    if (op === "put") mem[alm].set(k, v);
    if (op === "delete") mem[alm].delete(k);
    return op === "get" ? mem[alm].get(k) : op === "todo" ? [...mem[alm]] : undefined;
  }
  return new Promise((ok, no) => {
    const t = d.transaction(alm, op === "get" || op === "todo" ? "readonly" : "readwrite"),
      s = t.objectStore(alm);
    if (op === "todo") {
      const o = [],
        c = s.openCursor();
      c.onsuccess = () => {
        const x = c.result;
        if (x) {
          o.push([x.key, x.value]);
          x.continue();
        } else ok(o);
      };
      c.onerror = () => no(c.error);
      return;
    }
    const r = op === "put" ? s.put(v, k) : s[op](k);
    t.oncomplete = () => ok(r.result);
    t.onerror = () => no(t.error);
    t.onabort = () => no(t.error);
  });
}
