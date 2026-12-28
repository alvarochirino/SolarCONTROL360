/**
 * Formularios · catálogo y movimientos.
 */
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";
import { G, L } from "../base/estado.js";
import { num } from "../base/formato.js";
import { F } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { catalogo, mover, stock } from "../servicios/almacen.js";
import { categorias, cfg } from "../servicios/configuracion.js";
import { visibles } from "../servicios/expediente.js";

/* ---------- almacén, catálogo, configuración, usuarios ---------- */
F.movimiento = cod => ({
  titulo: "Movimiento de almacén",
  valores: { cod, tipo: "Entrada" },
  campos: [
    {
      k: "cod",
      l: "Material",
      t: "sel",
      op: catalogo()
        .filter(m => m.cat !== "MO")
        .map(m => [m.cod, `${m.cod} ${m.desc}`]),
      req: 1,
      ancho: 1,
    },
    {
      k: "tipo",
      l: "Movimiento",
      t: "sel",
      op: ["Entrada", "Salida", "Despacho a proyecto", "Devolución de proyecto", "Ajuste de inventario físico"],
      req: 1,
    },
    { k: "cant", l: "Cantidad", t: "num", req: 1, ayuda: "En un ajuste, la cantidad contada" },
    { k: "pid", l: "Proyecto", t: "sel", op: visibles().map(p => [p.id, p.codigo + " " + p.cliente]) },
    { k: "motivo", l: "Motivo o documento", req: 1 },
  ],
  async guardar(v) {
    if (v.cant < 0 || (v.cant === 0 && !v.tipo.startsWith("Ajuste"))) return "La cantidad debe ser mayor que cero.";
    const s = stock()[v.cod] || 0;
    if (["Salida", "Despacho a proyecto"].includes(v.tipo) && v.cant > s) return `En almacén hay ${num(s)}.`;
    if (v.tipo.includes("proyecto") && !v.pid) return "Elegir el proyecto.";
    if (v.tipo === "Entrada") await mover(v.cod, v.cant, "", v.motivo);
    else if (v.tipo === "Salida") await mover(v.cod, -v.cant, "", v.motivo);
    else if (v.tipo.startsWith("Ajuste")) await mover(v.cod, N.r2(v.cant - s), "", "Ajuste: " + v.motivo);
    else {
      const k = v.tipo.startsWith("Desp") ? 1 : -1;
      if (k < 0) {
        const r = L("movimientos")
          .filter(m => m.cod === v.cod && m.destino === v.pid)
          .reduce((a, m) => a + m.cant, 0);
        if (v.cant > r) return `El proyecto tiene ${num(r)}.`;
      }
      await mover(v.cod, -k * v.cant, "", v.motivo);
      await mover(v.cod, k * v.cant, v.pid, v.motivo);
    }
  },
});

F.material = cod => {
  const m = cod ? catalogo(1).find(x => x.cod === cod) : { desp: 0 };
  return {
    titulo: cod ? m.desc : "Nuevo material",
    valores: { ...m, inactivo: !!m.inactivo },
    intro: `Variables para fórmulas: <code>${[...T.VARS.map(v => v[0]), ...T.DERIV.map(v => v[0])].join(", ")}</code>. Funciones: techo, piso, redondeo, max, min, si(condición, a, b).`,
    campos: [
      ...(cod ? [] : [{ k: "cod", l: "Código", req: 1 }]),
      { k: "cat", l: "Categoría", t: "sel", op: categorias().map(c => [c[0], c[1]]), req: 1 },
      { k: "desc", l: "Descripción", req: 1, ancho: 1 },
      { k: "u", l: "Unidad", req: 1 },
      { k: "formula", l: "Fórmula de cantidad", ancho: 1, ayuda: "Vacío = cantidad manual con sustento" },
      { k: "desp", l: "Desperdicio técnico", u: "%", t: "num" },
      { k: "marca", l: "Marca" },
      { k: "modelo", l: "Modelo" },
      { k: "spec", l: "Especificación técnica", ancho: 1 },
      { k: "precio", l: "Precio unitario", u: "Bs", t: "num" },
      { k: "proveedor", l: "Proveedor" },
      { k: "inactivo", l: "No usar en proyectos nuevos", t: "chk" },
    ],
    async guardar(v) {
      const id = cod || v.cod.toUpperCase().replace(/[^A-Z0-9-]/g, "");
      if (!cod && catalogo(1).some(x => x.cod === id)) return "Ese código ya existe.";
      if (v.formula) {
        const u = {};
        [...T.VARS, ...T.DERIV].forEach(x => (u[x[0]] = 2));
        try {
          N.evaluar(v.formula, u);
        } catch (e) {
          return "Fórmula: " + e.message;
        }
      }
      delete v.cod;
      await guardar("catalogo", { ...(G("catalogo", id) || {}), ...v, id });
    },
  };
};

F.categoria = () => ({
  titulo: "Nueva categoría",
  campos: [
    { k: "k", l: "Clave de 2 o 3 letras", req: 1 },
    { k: "n", l: "Nombre", req: 1 },
  ],
  async guardar(v) {
    v.k = v.k.toUpperCase();
    if (!/^[A-Z]{2,3}$/.test(v.k) || categorias().some(c => c[0] === v.k)) return "La clave debe ser nueva y tener 2 o 3 letras.";
    const c = cfg();
    await guardar("config", { ...c, id: "general", categorias: [...c.categorias, v] });
  },
});
