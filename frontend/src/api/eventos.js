/** Avisos en vivo del servidor: qué registro cambió. Se reconecta solo. */
const oyentes = new Map();
let fuente = null,
  hubo = false;

export function escuchar(coleccion, fn) {
  if (!oyentes.has(coleccion)) oyentes.set(coleccion, new Set());
  oyentes.get(coleccion).add(fn);
}

const todos = () => oyentes.forEach(s => s.forEach(fn => fn(null)));

export function conectarEventos() {
  if (fuente) return;
  fuente = new EventSource("/api/eventos");
  fuente.onmessage = e => {
    const d = JSON.parse(e.data);
    if (d.todo) return todos();
    (oyentes.get(d.col) || []).forEach(fn => fn(d.id));
  };
  // Al volver la conexión se relee todo: pudo haber cambios mientras tanto.
  fuente.onopen = () => {
    if (hubo) todos();
    hubo = true;
  };
}
