/**
 * Traer proyectos desde ASMS.
 */
import { L } from "../../base/estado.js";
import { aviso } from "../../base/interfaz.js";
import { F } from "../../base/registro.js";
import { guardar } from "../../base/sincronizacion.js";

F.asms = () => ({
  titulo: "Traer proyectos desde ASMS",
  intro:
    "En ASMS: Reportes, Respaldo completo (JSON). Se crean los proyectos que aún no existen aquí; contratos y cobranzas siguen en ASMS.",
  boton: "Importar",
  campos: [{ k: "f", l: "Respaldo de ASMS", t: "archivo", acepta: "application/json,.json", req: 1 }],
  async guardar(v) {
    let r;
    try {
      r = JSON.parse(await v.f[0].text());
    } catch {
      return "El archivo no es un JSON válido.";
    }
    if (r.sistema !== "ASMS 1.0") return "El archivo no es un respaldo de ASMS 1.0.";
    const c = r.colecciones || {},
      cl = new Map((c.clientes || []).map(q => [q.id, q])),
      ct = new Map((c.contratos || []).map(q => [q.id, q]));
    let n = 0;
    for (const p of c.proyectos || []) {
      if (L("proyectos").some(q => q.asmsId === p.id)) continue;
      const q = cl.get(p.clienteId) || {},
        k = ct.get(p.contratoId) || {},
        i = (q.inmuebles || [])[0] || {},
        pd = p.predim || {};
      await guardar("proyectos", {
        id: "P" + Date.now().toString(36) + n,
        asmsId: p.id,
        contrato: k.codigo || "",
        codigo: p.codigo,
        cliente: q.nombre || "Sin nombre",
        telefono: q.telefono || q.whatsapp || "",
        direccion: i.direccion || q.direccion || "",
        municipio: q.municipio || "",
        lat: +i.lat || null,
        lon: +i.lon || null,
        tipo: +pd.bateria ? "Híbrida" : "On-grid",
        kwp: +pd.kWp || +k.kWp || null,
        bateria_kwh: +pd.bateria || null,
        responsable: p.responsableTecnico || "",
        inicio: p.inicio || "",
        fin: k.fechaEntrega || "",
        demo: !!(q.demo || k.demo),
        pro: { n_pan: +pd.paneles || null, n_inv: pd.kWInv ? 1 : null, kw_inv: +pd.kWInv || null },
      });
      n++;
    }
    if (!n) return "No hay proyectos nuevos en el respaldo.";
    aviso(`${n} proyecto(s) importados`);
    return false;
  },
});
