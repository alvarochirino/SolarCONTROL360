/**
 * Portal de noticias solares.
 */
import { B, NOT } from "../../enlaces.js";
import { api } from "../../api/index.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { S } from "../../base/estado.js";
import { esc } from "../../base/formato.js";
import { aviso } from "../../base/interfaz.js";
import { A } from "../../base/registro.js";

const TEMAS = ["Innovación", "Almacenamiento", "Proyectos", "Política", "Mercado", "Calidad y seguridad"];

const REG = ["Bolivia", "Latinoamérica", "Norteamérica", "Europa", "Asia y Oceanía", "África y Medio Oriente", "Mundo"];

const DIB = {
  // un dibujo por tema: no se copian fotos de los medios
  Innovación:
    '<path d="M20 78 38 34h64l18 44z" fill="#1d4a75"/><path d="M29 56h82M54 34l-8 44M86 34l8 44" stroke="#8fc1de" stroke-width="2"/><path d="M28 26 46 10h64L92 26z" fill="#f59a23" opacity=".9"/><path d="M62 10 46 26M88 10 70 26" stroke="#fff" stroke-width="1.5"/>',
  Almacenamiento:
    '<rect x="22" y="26" width="28" height="54" rx="3" fill="#237a49"/><rect x="56" y="26" width="28" height="54" rx="3" fill="#36a566"/><rect x="90" y="26" width="28" height="54" rx="3" fill="#237a49"/><path d="M72 34 62 54h8l-3 16 13-22h-8l3-14z" fill="#fff"/>',
  Proyectos:
    '<path d="M0 82h140V64Q100 48 70 60T0 58z" fill="#3f7a3b"/><circle cx="108" cy="24" r="13" fill="#f59a23"/><path d="M14 78 22 58h30l-4 20zM54 78l5-20h30l-1 20zM94 78l0-20h28l5 20z" fill="#1d4a75" stroke="#fff"/>',
  Política:
    '<path d="M24 36 70 12l46 24z" fill="#12304f"/><path d="M30 42h12v32H30zM54 42h12v32H54zM76 42h12v32H76zM98 42h12v32H98zM22 77h96v7H22z" fill="#1d4a75"/>',
  Mercado:
    '<path d="M20 80h104" stroke="#12304f" stroke-width="3"/><path d="M28 78V56h16v22zM54 78V44h16v34zM80 78V50h16v28zM106 78V26h16v52z" fill="#36a566"/><path d="M34 46 62 32l26 8 28-24" fill="none" stroke="#f59a23" stroke-width="4"/>',
  "Calidad y seguridad":
    '<path d="M70 10 34 24v24c0 20 14 32 36 38 22-6 36-18 36-38V24z" fill="#237a49"/><path d="m54 48 12 12 22-24" fill="none" stroke="#fff" stroke-width="7"/>',
};

const dib = t =>
  `<svg viewBox="0 0 140 90" aria-hidden="true" preserveAspectRatio="xMidYMid meet">${DIB[t] || DIB.Proyectos}</svg>`;

const items = () =>
  ((S.noticias || {}).items || [])
    .filter(n => /^https?:\/\//.test(n.url))
    .slice()
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

const larga = f => {
  const d = new Date(f + "T12:00");
  return isNaN(d) ? "" : d.toLocaleDateString("es-BO", { day: "numeric", month: "long" });
};

const nota = n =>
  `<article class="nt"><a href="${esc(n.url)}" target="_blank" rel="noopener">${dib(n.tema)}<div><p class="mt">${esc(n.region)} · ${esc(n.tema)}</p><h3>${esc(n.titulo)}</h3><p>${esc(n.resumen)}</p><small>${esc(n.fuente)}, ${larga(n.fecha)}</small></div></a></article>`;

function html(publico) {
  const f = S.filtro,
    q = (f.nq || "").toLowerCase(),
    todo = items(),
    l = todo.filter(
      n => (!f.nt || n.tema === f.nt) && (!f.nr || n.region === f.nr) && (!q || (n.titulo + n.resumen).toLowerCase().includes(q))
    ),
    filtra = f.nt || f.nr || q,
    g = (!filtra && l.find(n => n.destacada)) || l[0],
    en = (S.noticias || {}).en;
  const sel = (k, t, op) =>
    `<label>${t}<select id="fl-${k}" data-filtro="${k}"><option value="">Todas</option>${op.map(o => `<option ${f[k] === o ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
  return `<section class="noti"><header class="nh"><div><h1>Actualidad solar</h1><p>Energía solar, almacenamiento e innovación en el mundo${en ? `. Actualizado el ${B.fh(en)}` : ""}</p></div><div class="bots">${publico ? `<button class="b" data-ir="inicio">Volver</button>` : S.iaWeb ? `<button class="b pri" data-acc="noticias">Buscar noticias de hoy</button>` : ""}</div></header>
      ${todo.length ? `<div class="filtros"><label>Buscar<input id="fl-nq" data-filtro="nq" value="${esc(f.nq || "")}"></label>${sel("nr", "Región", REG)}${sel("nt", "Tema", TEMAS)}</div>` : ""}
      ${g ? `<article class="np"><a href="${esc(g.url)}" target="_blank" rel="noopener"><div><p class="mt">${esc(g.region)} · ${esc(g.tema)}</p><h2>${esc(g.titulo)}</h2><p>${esc(g.resumen)}</p><small>${esc(g.fuente)}, ${larga(g.fecha)}. Leer en la fuente</small></div></a></article>` : ""}
      ${
        filtra
          ? `<div class="ng">${l
              .filter(n => n !== g)
              .map(nota)
              .join("")}</div>`
          : [
              ["Bolivia y Latinoamérica", n => ["Bolivia", "Latinoamérica"].includes(n.region)],
              ["Innovación", n => n.tema === "Innovación"],
              ["Mundo", () => true],
            ]
              .map(
                (
                  s =>
                  ([t, c]) => {
                    const r = l.filter(n => n !== g && !s.has(n) && c(n));
                    r.forEach(n => s.add(n));
                    return r.length ? `<h2 class="ns">${t}</h2><div class="ng">${r.map(nota).join("")}</div>` : "";
                  }
                )(new Set())
              )
              .join("")
      }
      ${l.length ? `<p class="nota">Los resúmenes son propios y están traducidos. La nota completa está en cada medio.</p>` : `<div class="vacio"><p>${todo.length ? "Ninguna noticia coincide con el filtro." : "Todavía no hay noticias cargadas."}</p></div>`}</section>`;
}

const breves = n =>
  items()
    .sort((a, b) => (b.destacada ? 1 : 0) - (a.destacada ? 1 : 0))
    .slice(0, n)
    .map(
      x =>
        `<li><a href="${esc(x.url)}" target="_blank" rel="noopener"><b>${esc(x.titulo)}</b><small>${esc(x.fuente)}, ${larga(x.fecha)}</small></a></li>`
    )
    .join("");

A.noticias = async b => {
  if (!S.iaWeb) return aviso("La búsqueda no está disponible en esta cuenta.", 1);
  b.disabled = true;
  aviso("Buscando noticias en medios del sector. Puede tardar un par de minutos.");
  try {
    const hoy = N.hoy(),
      lim = new Date(Date.now() - 12 * 864e5).toISOString().slice(0, 10),
      ya = items()
        .slice(0, 40)
        .map(n => n.url);
    const r = await S.ia.json(
      `Busca en la web las noticias más recientes (del ${lim} al ${hoy}) sobre energía solar fotovoltaica, almacenamiento e innovación solar en el mundo, con prioridad para Bolivia y Latinoamérica. Usa medios reconocidos (pv magazine, PV Tech, Energy-Storage.news, BNamericas, prensa nacional, universidades). Devuelve entre 8 y 14 noticias distintas, de varias regiones. Sólo noticias que hayas encontrado, con la dirección exacta del artículo (no la portada) y su fecha de publicación. No inventes nada. Redacta título y resumen en español con palabras propias; resumen de una o dos frases, sin copiar.\nTemas permitidos: ${TEMAS.join(", ")}. Regiones: ${REG.join(", ")}.\nNo repitas estas: ${ya.join(" ")}\nResponde sólo un arreglo JSON: [{"titulo":"","resumen":"","fecha":"AAAA-MM-DD","fuente":"","url":"https://…","region":"","tema":""}]`,
      { webSearch: true, cache: false }
    );
    const s = (z, k) => (typeof z === "string" ? z.trim().slice(0, k) : ""),
      nv = (Array.isArray(r) ? r : [])
        .map(n => ({
          titulo: s(n.titulo, 180),
          resumen: s(n.resumen, 420),
          fecha: s(n.fecha, 10),
          fuente: s(n.fuente, 60),
          url: s(n.url, 500),
          region: REG.includes(n.region) ? n.region : "Mundo",
          tema: TEMAS.includes(n.tema) ? n.tema : "Proyectos",
        }))
        .filter(
          n =>
            n.titulo &&
            n.fuente &&
            /^https:\/\/[^/]+\/.+/.test(n.url) &&
            /^\d{4}-\d\d-\d\d$/.test(n.fecha) &&
            n.fecha <= hoy &&
            n.fecha >= lim &&
            !ya.includes(n.url)
        );
    if (!nv.length) return aviso("No se encontraron noticias nuevas.");
    const doc = { en: new Date().toISOString(), por: S.uid, items: [...nv, ...items()].slice(0, 120) };
    await api.noticias.guardar(doc);
    S.noticias = doc;
    B.pintar();
    aviso(`${nv.length} noticias nuevas`);
  } catch (e) {
    aviso(
      { not_granted: "No se autorizó el uso del asistente.", rate_limited: "Se alcanzó el límite de uso. Intentar más tarde." }[
        e.code
      ] || "No se pudo completar la búsqueda. Intentar de nuevo.",
      1
    );
  } finally {
    b.disabled = false;
  }
};

Object.assign(NOT, { html, breves, items });
