/**
 * Menú, pestañas del expediente y ruta actual.
 */

/* ---------- navegación ---------- */
export const NAV = [
  ["inicio", "Inicio", "M3 11 12 4l9 7v9h-6v-6H9v6H3z"],
  ["proyectos", "Proyectos", "M4 5h16v4H4zM4 11h16v4H4zM4 17h10v3H4z"],
  [
    "cotizador",
    "Cotizador",
    "M5 3h14v18H5zM8 6h8v4H8zM8.500 14h.1M12 14h.1M15.500 14h.1M8.500 17.500h.1M12 17.500h.1M15.500 17.500h.1",
  ],
  ["tablero", "Tablero", "M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z"],
  ["compras", "Compras", "M3 4h3l2 11h10l2-8H7M9 20a1 1 0 1 0 0-.1M17 20a1 1 0 1 0 0-.1"],
  ["pagos", "Pagos", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 19h2v2h-2zM19 14h2M14 20h2"],
  ["almacen", "Almacén", "M3 9 12 4l9 5v11H3zM8 20v-7h8v7"],
  ["catalogo", "Catálogo técnico", "M5 3h11l3 3v15H5zM8 9h8M8 13h8M8 17h5"],
  ["personal", "Personal", "M9 11a3 3 0 1 0 0-.1M3 20c0-4 12-4 12 0M16 11a2.500 2.500 0 1 0 0-.1M17 15c3 0 4 2 4 5"],
  ["seguridad", "Seguridad", "M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6zM9 12l2 2 4-4"],
  ["reportes", "Reportes", "M6 3h9l4 4v14H6zM9 17v-4M12.500 17v-7M16 17v-2"],
  ["noticias", "Noticias", "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 2M7 9h7M7 12h7M7 15h4"],
  ["campo", "App de campo", "M7 2h10v20H7zM11 19h2"],
  [
    "config",
    "Configuración",
    "M12 9a3 3 0 1 0 .1 0M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2 2M16.400 16.400l2 2M18.400 5.600l-2 2M7.600 16.400l-2 2",
  ],
];

export const TABS = [
  ["resumen", "Resumen"],
  ["documento", "Proyecto CRE"],
  ["inspeccion", "Inspección"],
  ["computo", "Cómputo"],
  ["compras", "Compras"],
  ["gastos", "Gastos"],
  ["avance", "Avance"],
  ["fotos", "Fotos"],
  ["cuadrilla", "Cuadrilla"],
  ["seguridad", "Seguridad"],
  ["danos", "Daños"],
  ["cambios", "Imprevistos"],
  ["pruebas", "Pruebas"],
  ["equipos", "Equipos"],
  ["actas", "Actas"],
  ["asistente", "Asistente"],
];

export let actual = null;

try {
  actual = localStorage.getItem("sc360-proy");
} catch {}

export const ruta = () => {
  const t = location.hash.slice(1);
  if (/^campo(-|$)/.test(t)) return { v: "campo", h: t };
  const m = t.match(/^p-([^-]+)-(\w+)$/);
  if (m) {
    if (m[1] !== actual) {
      actual = m[1];
      try {
        localStorage.setItem("sc360-proy", actual);
      } catch {}
    }
    return { v: "proyecto", id: m[1], tab: m[2] };
  }
  return { v: NAV.some(n => n[0] === t) ? t : "inicio" };
};

/** Cambia «actual» desde otros módulos (una importación es de sólo lectura). */
export const fijarActual = v => (actual = v);
