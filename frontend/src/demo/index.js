/**
 * Demostración · cargar y quitar.
 */
import { B, O } from "../enlaces.js";
import { api } from "../api/index.js";
import { L, S } from "../base/estado.js";
import { nid } from "../base/formato.js";
import { aviso } from "../base/interfaz.js";
import { A } from "../base/registro.js";
import { guardar } from "../base/sincronizacion.js";
import { CASOS, caso, personal } from "./casos.js";
import { gastos } from "./gastos.js";
import { d } from "./laminas.js";

A.demo = async () => {
  if (!S.owner) return aviso("Sólo el propietario carga la demostración.", 1);
  if (L("proyectos").some(p => p.demo && !p.asmsId)) {
    if (L("gastos").some(g => g.demo)) return aviso("La demostración ya está cargada.");
    aviso("Agregando gastos y transportes de demostración…");
    await gastos();
    location.hash = "pagos";
    return aviso("Gastos de demostración listos. Se están enviando a la base.");
  }
  aviso("Preparando seis viviendas de demostración. No cierre la página hasta que arriba diga «Al día».");
  const per = await personal();
  for (const m of O.catalogo())
    if (["HE", "SE"].includes(m.cat) || ["ES-11", "CO-01", "CO-02", "PT-09", "DC-07"].includes(m.cod))
      await guardar("movimientos", {
        id: nid("MOV"),
        demo: true,
        cod: m.cod,
        cant: m.cat === "SE" ? 12 : m.cat === "HE" ? 3 : 60,
        destino: "",
        motivo: "Inventario inicial de demostración",
        ref: "",
        fecha: d(-90),
      });
  let uno;
  for (const k of CASOS) {
    const id = await caso(k, per);
    uno = uno || id;
  }
  await gastos();
  try {
    localStorage.setItem("sc360-proy", uno);
  } catch {}
  location.hash = `p-${uno}-resumen`;
  location.hash = "proyectos";
  aviso("Demostración preparada. Se está enviando a la base.");
};

A.quitardemo = async () => {
  if (!S.owner) return;
  const ps = new Set(
    L("proyectos")
      .filter(p => p.demo && !p.asmsId)
      .map(p => p.id)
  );
  if (!ps.size) return aviso("No hay demostración cargada.");
  if (S.pend.size) return aviso("Esperar a que termine el envío pendiente.", 1);
  aviso("Quitando demostración. Puede tardar un par de minutos.");
  const as = new Set(),
    rt = [],
    cis = [];
  for (const c of B.COLS)
    for (const x of L(c))
      if (ps.has(x.proyectoId) || (c === "proyectos" && ps.has(x.id)) || (["personal", "movimientos"].includes(c) && x.demo)) {
        [x.assetId, x.thumbId].forEach(a => a && as.add(a));
        rt.push([c, x.id]);
        if (x.tieneCI) cis.push((c === "proyectos" ? "C-" : "") + x.id);
      }
  // También los movimientos hechos al probar en esas obras: dejarían existencias que no existen.
  const ids = new Set(rt.map(r => r[1]));
  for (const m of L("movimientos")) if (!ids.has(m.id) && (ps.has(m.destino) || ids.has(m.ref))) rt.push(["movimientos", m.id]);
  rt.sort((a, b) => (a[0] === "proyectos") - (b[0] === "proyectos"));
  for (const [c, i] of rt) {
    await api.registros.borrar(c, i);
    S.D[c].delete(i);
  }
  for (const k of cis) await api.identidades.borrar(k);
  for (const a of as) await api.archivos.borrar(a).catch(() => {});
  await api.usuarios.quitarDemo();
  location.hash = "inicio";
  B.pintar();
  aviso("Demostración quitada");
};
