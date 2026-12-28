/**
 * App de campo · mensajes de seguridad y guía.
 */
import { APP, B, O } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { esc } from "../base/formato.js";
import { A } from "../base/registro.js";
import { actual } from "./pasos.js";

/* Mensajes de seguridad. ámbito: A altura, E eléctrico, G general. Son recordatorios: no reemplazan el plan de trabajo. */
export const SEG = [
  ["A", "Antes de subir, revise costuras, hebillas y anillos de su arnés. Si algo no le convence, no lo use y avise."],
  ["A", "Manténgase siempre conectado a la línea de vida, también en los trabajos cortos."],
  ["A", "Apoye la escalera en piso firme, asegúrela y suba mirando hacia ella, con las manos libres."],
  ["A", "Camine sobre los apoyos que indicó la inspección. Las planchas y las tejas no sostienen el peso de una persona."],
  ["A", "Si empieza a llover o el viento mueve los paneles, detenga el trabajo y baje con calma."],
  ["A", "Ate las herramientas. Lo que cae desde el techo puede lastimar a un compañero."],
  ["A", "No suba solo. Otra persona debe estar cerca y conocer el plan de rescate."],
  ["E", "Los paneles generan tensión mientras reciben luz. Trate todo cable DC como energizado hasta medirlo."],
  ["E", "No desconecte un MC4 bajo carga: puede formarse un arco eléctrico. Primero apague y abra el seccionador."],
  ["E", "Bloquee, etiquete y mida. Si no midió, no está sin tensión."],
  ["E", "Compruebe su instrumento en un punto conocido antes y después de medir."],
  ["E", "Quítese anillos, reloj y cadenas antes de trabajar en un tablero."],
  ["E", "Una unión MC4 debe ser de la misma marca y tipo. Mezclarlas puede causar un incendio."],
  ["E", "Las baterías siguen con energía aunque el inversor esté apagado. Use herramienta aislada."],
  ["G", "Tome agua seguido y descanse a la sombra. Mareo o dolor de cabeza son señal de parar."],
  ["G", "Levanten los paneles entre dos personas, con la espalda recta y sin girar el cuerpo."],
  ["G", "Mantenga a niños y mascotas fuera del área. Una cinta a tiempo evita un accidente."],
  ["G", "Si algo no parece seguro, usted puede detener el trabajo. Avisar es cuidar a todos."],
  ["G", "Use gafas al perforar y guantes al manipular perfiles cortados."],
  ["G", "Un área ordenada evita tropiezos. Recoja recortes y tornillos antes de seguir."],
  ["G", "Protéjase del sol: gorra bajo el casco, manga larga y bloqueador."],
  ["G", "Un casi accidente también se registra. Así evitamos que le pase a otra persona."],
];

export const ANTES = {
  9: ["Confirme con su compañero los puntos de anclaje.", "Marque las correas antes de perforar."],
  10: ["Suban los paneles de a uno y entre dos personas.", "No pise ni apoye herramientas sobre los paneles."],
  11: ["Revise que no haya instalaciones ocultas donde va a perforar."],
  12: ["Cubra o mantenga abiertos los strings mientras tiende el cable.", "Compruebe la polaridad antes de conectar."],
  13: ["Deje las distancias de ventilación que pide el manual."],
  14: ["Verifique polaridad y ventilación antes de conectar la batería."],
  15: ["Confirme que la alimentación del tablero está bloqueada y medida."],
  16: ["Verifique que no haya tuberías ni cables enterrados."],
  17: ["Repase el bloqueo y la medición con su supervisor."],
  19: ["Mantenga a los demás lejos de los puntos de prueba."],
  21: ["Siga la secuencia de encendido del fabricante.", "Nadie debe estar trabajando en los circuitos al energizar."],
};

export const HC = T.HITOS.filter(h => h.n >= 7 && h.n <= 23);

let giro = Math.floor(Math.random() * 50);

export const consejo = amb => {
  const l = SEG.filter(s => s[0] === "G" || !amb || amb.includes(s[0]));
  return l[giro % l.length][1];
};

A.consejo = () => {
  giro++;
  B.pintar();
};

export const guia = (amb, t) =>
  `<aside class="guia"><img src="/img/guia.jpg" alt=""><div><b>Su seguridad primero</b><p>${esc(t || consejo(amb))}</p></div>${t ? "" : `<button data-acc="consejo" aria-label="Ver otro consejo">Otro</button>`}</aside>`;

setInterval(() => {
  if (document.body.classList.contains("encampo") && !document.hidden) {
    giro++;
    const x = O.ctx(APP.actual());
    B.aviso("Un momento por su seguridad: " + consejo(x && (actual(x) || {}).riesgo));
  }
}, 25 * 60000);
