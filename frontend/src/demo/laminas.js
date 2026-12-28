/**
 * Demostración · imágenes ilustradas.
 */
import { DOCS } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { NUCLEO as N } from "@sc360/compartido/nucleo.js";

export const r2 = N.r2;

export const d = n => {
  const t = new Date();
  t.setDate(t.getDate() + n);
  return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
};

/* Láminas ilustradas por tipo de evidencia, rotuladas como demostración */
const cache = {};

export async function lamina(cat) {
  if (cache[cat]) return cache[cat];
  const nom = T.FOTOS.find(f => f[0] === cat)[1],
    c = document.createElement("canvas");
  c.width = 960;
  c.height = 720;
  const g = c.getContext("2d"),
    R = (x, y, w, h, k) => {
      g.fillStyle = k;
      g.fillRect(x, y, w, h);
    },
    P = (p, k, b) => {
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fillStyle = k;
      g.fill();
      if (b) {
        g.strokeStyle = b;
        g.lineWidth = 3;
        g.stroke();
      }
    },
    Ln = (p, k, w) => {
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.strokeStyle = k;
      g.lineWidth = w;
      g.lineCap = g.lineJoin = "round";
      g.stroke();
    },
    O2 = (x, y, r, k) => {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = k;
      g.fill();
    };
  const techo = [
    "INMUEBLE",
    "TECHO",
    "CUBIERTA",
    "SOMBRAS",
    "SOPORTES",
    "PANELES",
    "PUESTA",
    "PROVISIONAL",
    "DEFINITIVA",
    "CUADRILLA",
  ].includes(cat);
  if (techo) {
    const s = g.createLinearGradient(0, 0, 0, 420);
    s.addColorStop(0, "#7fb6d9");
    s.addColorStop(1, "#e4f0f4");
    g.fillStyle = s;
    g.fillRect(0, 0, 960, 640);
    O2(840, 90, 42, "#ffd25e");
    R(0, 560, 960, 160, "#7f9c6b");
    R(150, 400, 660, 220, "#eee6d6");
    R(230, 450, 90, 80, "#7fa9c4");
    R(430, 450, 100, 170, "#7a5234");
    R(640, 450, 90, 80, "#7fa9c4");
    P(
      [
        [90, 410],
        [250, 200],
        [870, 200],
        [870, 410],
      ],
      cat === "CUBIERTA" ? "#c9b79a" : "#8d9aa5"
    );
    for (let k = 0; k < 16; k++)
      Ln(
        [
          [270 + k * 40, 202],
          [130 + k * 48, 408],
        ],
        cat === "CUBIERTA" ? "#6e5236" : "#75828d",
        cat === "CUBIERTA" ? 9 : 3
      );
    if (cat === "SOPORTES")
      for (const y of [250, 300, 345, 385])
        Ln(
          [
            [260 - (y - 250) * 0.7, y],
            [850, y],
          ],
          "#dfe7ec",
          8
        );
    const np = { PANELES: 6, PUESTA: 10, PROVISIONAL: 10, DEFINITIVA: 10 }[cat] || 0;
    for (let i = 0; i < np; i++) {
      const k = i % 5,
        r = (i / 5) | 0,
        x = 300 + k * 108 - r * 62,
        y = 218 + r * 92;
      P(
        [
          [x, y],
          [x + 98, y],
          [x + 40, y + 82],
          [x - 58, y + 82],
        ],
        "#173a5e",
        "#dfe7ec"
      );
      Ln(
        [
          [x - 29, y + 41],
          [x + 69, y + 41],
        ],
        "#5b93bd",
        2
      );
    }
    if (cat === "SOMBRAS") {
      R(66, 300, 26, 290, "#6e5236");
      O2(80, 270, 95, "#4d7f45");
      O2(30, 330, 60, "#5b8f52");
      P(
        [
          [90, 410],
          [250, 200],
          [400, 200],
          [300, 410],
        ],
        "#00000044"
      );
    }
    if (cat === "CUADRILLA")
      for (const x of [300, 460, 620]) {
        R(x - 34, 420, 68, 120, "#e87a1d");
        R(x - 34, 465, 68, 10, "#f7e27a");
        R(x - 28, 540, 24, 90, "#1d3a5c");
        R(x + 4, 540, 24, 90, "#1d3a5c");
        O2(x, 385, 30, "#b57a50");
        P(
          [
            [x - 38, 376],
            [x + 38, 376],
            [x + 26, 344],
            [x - 26, 344],
          ],
          "#ffc233"
        );
      }
    if (cat === "TECHO") {
      O2(560, 320, 18, "#a55b32");
      O2(600, 345, 10, "#a55b32");
    }
  } else {
    R(0, 0, 960, 640, "#e6dfd0");
    for (let y = 0; y < 560; y += 56)
      for (let x = ((y / 56) % 2) * -60; x < 960; x += 120) {
        g.strokeStyle = "#d4cbb8";
        g.lineWidth = 2;
        g.strokeRect(x, y, 120, 56);
      }
    R(0, 560, 960, 160, "#a9a294");
    const caja = (x, y, w, h, k) => {
      R(x + 8, y + 8, w, h, "#00000022");
      R(x, y, w, h, k);
      g.strokeStyle = "#51606d";
      g.lineWidth = 4;
      g.strokeRect(x, y, w, h);
    };
    if (cat === "INVERSOR") {
      caja(330, 140, 300, 300, "#f4f6f7");
      R(400, 190, 160, 60, "#1d3a5c");
      O2(420, 300, 10, "#36a566");
      Ln(
        [
          [400, 440],
          [400, 560],
        ],
        "#3b4650",
        14
      );
      Ln(
        [
          [540, 440],
          [540, 560],
        ],
        "#c33",
        10
      );
    }
    if (cat === "BATERIAS")
      for (const y of [130, 270, 410]) {
        caja(310, y, 340, 120, "#eef2f4");
        R(340, y + 34, 60, 52, "#237a49");
        Ln(
          [
            [600, y + 40],
            [600, y + 80],
          ],
          "#f59a23",
          10
        );
      }
    if (["TABLEROS", "PROTECCIONES"].includes(cat)) {
      caja(230, 110, 500, 400, "#cfd8de");
      for (const y of [190, 340])
        for (let k = 0; k < 6; k++) {
          R(270 + k * 70, y, 58, 100, "#fbfcfc");
          R(288 + k * 70, y + 34, 22, 34, k % 3 ? "#1d3a5c" : "#c62828");
        }
    }
    if (cat === "CANALIZACION") {
      Ln(
        [
          [120, 90],
          [120, 330],
          [820, 330],
          [820, 560],
        ],
        "#70808d",
        30
      );
      for (const x of [220, 400, 580, 740]) R(x, 306, 16, 48, "#3b4650");
      caja(440, 280, 100, 100, "#dfe5e9");
    }
    if (cat === "CABLEADO") {
      for (let k = 0; k < 4; k++)
        Ln(
          [
            [90, 180 + k * 40],
            [420, 200 + k * 40],
            [560, 420 - k * 20],
            [880, 400 + k * 22],
          ],
          k % 2 ? "#17191c" : "#c62828",
          15
        );
      R(420, 190, 60, 180, "#3b4650");
    }
    if (cat === "TIERRA") {
      R(0, 430, 960, 210, "#8a6a48");
      R(470, 330, 18, 280, "#b8733a");
      Ln(
        [
          [479, 370],
          [640, 340],
          [820, 120],
        ],
        "#4da35a",
        14
      );
      caja(400, 410, 160, 60, "#aeb8bf");
    }
    if (cat === "PRUEBAS") {
      caja(360, 150, 240, 380, "#f0b429");
      R(395, 190, 170, 90, "#dfeadb");
      g.fillStyle = "#17222d";
      g.font = "700 54px sans-serif";
      g.fillText("499,0 V", 398, 252);
      O2(480, 380, 56, "#3b4650");
      Ln(
        [
          [430, 530],
          [330, 600],
        ],
        "#c62828",
        10
      );
      Ln(
        [
          [530, 530],
          [640, 600],
        ],
        "#17191c",
        10
      );
    }
    if (cat === "MATERIALES") {
      for (let k = 0; k < 4; k++)
        P(
          [
            [130 + k * 26, 540 - k * 14],
            [430 + k * 26, 540 - k * 14],
            [430 + k * 26, 300 - k * 14],
            [130 + k * 26, 300 - k * 14],
          ],
          "#173a5e",
          "#dfe7ec"
        );
      caja(600, 380, 190, 160, "#c89b62");
      caja(640, 260, 150, 120, "#d6ab74");
    }
    if (cat === "HERRAMIENTAS") {
      R(180, 420, 600, 30, "#7a5234");
      R(250, 330, 150, 60, "#f59a23");
      R(300, 380, 44, 60, "#3b4650");
      Ln(
        [
          [480, 410],
          [640, 330],
        ],
        "#51606d",
        20
      );
      O2(655, 322, 26, "#51606d");
      caja(690, 320, 70, 100, "#f0b429");
    }
    if (cat === "INCIDENTES") {
      P(
        [
          [480, 130],
          [300, 450],
          [660, 450],
        ],
        "#f59a23",
        "#17191c"
      );
      g.fillStyle = "#17191c";
      g.font = "700 190px sans-serif";
      g.fillText("!", 452, 410);
    }
  }
  R(0, 640, 960, 80, "#12304f");
  g.fillStyle = "#fff";
  g.font = "600 30px sans-serif";
  g.fillText("Demostración · " + nom, 28, 692);
  const b = await new Promise(r => c.toBlob(r, "image/jpeg", 0.82));
  return (cache[cat] = new File([b], `demo-${cat.toLowerCase()}.jpg`, { type: "image/jpeg" }));
}

export function rubrica(s) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 200;
  const g = c.getContext("2d");
  g.strokeStyle = "#12304f";
  g.lineWidth = 4;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(60, 130);
  for (let i = 1; i < 26; i++)
    g.quadraticCurveTo(50 + i * 17, 60 + 70 * Math.abs(Math.sin(i * s)), 62 + i * 18, 110 + 26 * Math.cos(i * s * 1.7));
  g.stroke();
  g.fillStyle = "#5b6b7a";
  g.font = "26px sans-serif";
  g.fillText("Firma de demostración", 190, 188);
  return c.toDataURL("image/png");
}

/* Gastos, transportes y pagos. El QR contiene un texto de demostración, no una orden de cobro. */
export async function papel(tit, lin, qr) {
  const c = document.createElement("canvas");
  c.width = 720;
  c.height = qr ? 800 : 940;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#12304f";
  g.fillRect(0, 0, 720, 96);
  g.fillStyle = "#fff";
  g.font = "700 34px sans-serif";
  g.fillText(tit, 32, 60);
  g.fillStyle = "#17222d";
  if (qr) {
    const ZXing = await DOCS.lib("zxing");
    const m = new ZXing.QRCodeWriter().encode(qr, ZXing.BarcodeFormat.QR_CODE, 60, 60, new Map()),
      e = 520 / m.getWidth();
    for (let y = 0; y < m.getHeight(); y++)
      for (let x = 0; x < m.getWidth(); x++) if (m.get(x, y)) g.fillRect(100 + x * e, 120 + y * e, e + 0.6, e + 0.6);
    g.font = "600 28px sans-serif";
    lin.forEach((t, i) => g.fillText(t, 60, 690 + i * 40));
  } else {
    g.font = "26px sans-serif";
    lin.forEach((t, i) => g.fillText(t, 36, 170 + i * 52));
    g.strokeStyle = "#c62828";
    g.lineWidth = 5;
    g.strokeRect(150, 760, 420, 90);
    g.fillStyle = "#c62828";
    g.font = "700 40px sans-serif";
    g.fillText("DEMOSTRACIÓN", 200, 820);
  }
  const b = await new Promise(r => c.toBlob(r, "image/png"));
  return new File([b], tit.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-demo.png", { type: "image/png" });
}
