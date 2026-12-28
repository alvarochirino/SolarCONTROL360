/**
 * Filtros de proyectos y mapa.
 */
import { O } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { S } from "../base/estado.js";
import { esc } from "../base/formato.js";
import { vac } from "./componentes.js";

export function filtrar() {
  const f = S.filtro,
    q = (f.q || "").toLowerCase();
  return O.visibles()
    .map(p => O.ctx(p.id))
    .filter(x => {
      const p = x.p;
      return (
        (!q || [p.codigo, p.cliente, p.direccion].join(" ").toLowerCase().includes(q)) &&
        (!f.estado || x.estado === +f.estado) &&
        (!f.municipio || p.municipio === f.municipio) &&
        (!f.zona || p.zona === f.zona) &&
        (!f.tipo || p.tipo === f.tipo) &&
        (!f.tecnico || p.responsable === f.tecnico) &&
        (!f.supervisor || p.supervisor === f.supervisor) &&
        (!f.desde || (p.inicio || "") >= f.desde) &&
        (!f.hasta || (p.inicio || "9") <= f.hasta) &&
        (!f.kwp || (f.kwp === "a" ? p.kwp <= 5 : f.kwp === "b" ? p.kwp > 5 && p.kwp <= 10 : p.kwp > 10))
      );
    });
}

export const filtros = todo => {
  const f = S.filtro,
    u = k =>
      [
        ...new Set(
          O.visibles()
            .map(p => p[k])
            .filter(Boolean)
        ),
      ].sort(),
    s = (k, t, op) =>
      `<label>${t}<select data-filtro="${k}" id="fl-${k}"><option value="">Todos</option>${op
        .map(o => {
          const [a, b] = Array.isArray(o) ? o : [o, o];
          return `<option value="${esc(a)}" ${String(f[k] || "") === String(a) ? "selected" : ""}>${esc(b)}</option>`;
        })
        .join("")}</select></label>`;
  return `<div class="filtros"><label>Buscar<input id="fl-q" data-filtro="q" value="${esc(f.q || "")}" placeholder="Código, cliente o dirección"></label>${s(
    "estado",
    "Estado",
    T.ESTADOS.map((e, i) => [i + 1, e])
  )}${
    todo
      ? s("supervisor", "Supervisor", u("supervisor")) +
        s("tecnico", "Técnico", u("responsable")) +
        s("municipio", "Municipio", u("municipio")) +
        s("zona", "Zona", u("zona")) +
        s("tipo", "Tipo", ["On-grid", "Híbrida", "Off-grid"]) +
        s("kwp", "Potencia", [
          ["a", "Hasta 5 kWp"],
          ["b", "5 a 10 kWp"],
          ["c", "Más de 10 kWp"],
        ]) +
        `<label>Inicio desde<input type="date" id="fl-desde" data-filtro="desde" value="${esc(f.desde || "")}"></label><label>Hasta<input type="date" id="fl-hasta" data-filtro="hasta" value="${esc(f.hasta || "")}"></label>`
      : ""
  }</div>`;
};

export function mapa(xs) {
  const p = xs.filter(x => x.p.lat);
  if (!p.length) return vac("Ningún proyecto tiene coordenadas registradas.");
  let a = Math.min(...p.map(x => x.p.lat)),
    b = Math.max(...p.map(x => x.p.lat)),
    c = Math.min(...p.map(x => x.p.lon)),
    d = Math.max(...p.map(x => x.p.lon));
  const m = Math.max(b - a, d - c, 0.01) * 0.65,
    my = (a + b) / 2,
    mx = (c + d) / 2,
    W = 1000,
    H = 460,
    X = l => W / 2 + (((l - mx) / m) * H) / 2,
    Y = l => H / 2 - (((l - my) / m) * H) / 2,
    g = [];
  for (let i = -4; i <= 4; i++) {
    const lo = mx + (i * m) / 2,
      la = my + (i * m) / 2;
    if (X(lo) > 0 && X(lo) < W)
      g.push(`<line x1="${X(lo)}" x2="${X(lo)}" y1="0" y2="${H}"/><text x="${X(lo) + 5}" y="${H - 8}">${lo.toFixed(3)}</text>`);
    if (Y(la) > 0 && Y(la) < H)
      g.push(`<line y1="${Y(la)}" y2="${Y(la)}" x1="0" x2="${W}"/><text x="6" y="${Y(la) - 5}">${la.toFixed(3)}</text>`);
  }
  return `<div class="scroll"><svg class="mapa" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ubicación de ${p.length} proyectos"><g class="rejm">${g.join("")}</g>${p.map(x => `<a href="#p-${esc(x.p.id)}-resumen"><circle cx="${X(x.p.lon)}" cy="${Y(x.p.lat)}" r="11" class="${x.estado >= 14 ? "ok" : ""}"/><text class="et" x="${X(x.p.lon) + 16}" y="${Y(x.p.lat) + 5}">${esc(x.p.codigo)}</text></a>`).join("")}</svg></div><ul class="chips">${p.map(x => `<li><a href="https://www.google.com/maps?q=${+x.p.lat},${+x.p.lon}" target="_blank" rel="noopener">${esc(x.p.codigo)} en Google Maps</a></li>`).join("")}</ul>`;
}
