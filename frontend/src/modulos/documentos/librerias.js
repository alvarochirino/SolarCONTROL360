/**
 * Librerías pesadas (se cargan sólo al usarlas) y descargas.
 */
const CARGAR = {
  exceljs: async () => (await import("exceljs")).default,
  zxing: () => import("@zxing/library"),
  /** jsPDF con el complemento de tablas. */
  async jspdf() {
    const [{ jsPDF }, { applyPlugin }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    applyPlugin(jsPDF);
    return jsPDF;
  },
  async pdfjs() {
    const [m, w] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
    m.GlobalWorkerOptions.workerSrc = w.default;
    return m;
  },
};

const carg = {};

/** const ExcelJS = await lib("exceljs") */
export const lib = nombre =>
  carg[nombre] ||
  (carg[nombre] = CARGAR[nombre]().catch(() => {
    delete carg[nombre];
    throw new Error("Hace falta conexión para generar este archivo.");
  }));

export async function bajar(nombre, data) {
  const a = document.createElement("a"),
    u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
  a.href = u;
  a.download = nombre.replace(/[^\p{L}\p{N} ._-]/gu, "-");
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
