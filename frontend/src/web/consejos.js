/**
 * Consejos de seguridad de la pantalla de acceso. Son recordatorios: no reemplazan el plan de trabajo.
 */
const CONSEJOS = [
  "Antes de subir, revise costuras, hebillas y anillos de su arnés. Si algo no le convence, no lo use y avise.",
  "Manténgase siempre conectado a la línea de vida, también en los trabajos cortos.",
  "Apoye la escalera en piso firme, asegúrela y suba mirando hacia ella, con las manos libres.",
  "Camine sobre los apoyos que indicó la inspección. Las planchas y las tejas no sostienen el peso de una persona.",
  "Si empieza a llover o el viento mueve los paneles, detenga el trabajo y baje con calma.",
  "Ate las herramientas. Lo que cae desde el techo puede lastimar a un compañero.",
  "No suba solo. Otra persona debe estar cerca y conocer el plan de rescate.",
  "Los paneles generan tensión mientras reciben luz. Trate todo cable DC como energizado hasta medirlo.",
  "No desconecte un MC4 bajo carga: puede formarse un arco eléctrico. Primero apague y abra el seccionador.",
  "Bloquee, etiquete y mida. Si no midió, no está sin tensión.",
  "Compruebe su instrumento en un punto conocido antes y después de medir.",
  "Quítese anillos, reloj y cadenas antes de trabajar en un tablero.",
  "Una unión MC4 debe ser de la misma marca y tipo. Mezclarlas puede causar un incendio.",
  "Las baterías siguen con energía aunque el inversor esté apagado. Use herramienta aislada.",
  "Tome agua seguido y descanse a la sombra. Mareo o dolor de cabeza son señal de parar.",
  "Levanten los paneles entre dos personas, con la espalda recta y sin girar el cuerpo.",
  "Mantenga a niños y mascotas fuera del área. Una cinta a tiempo evita un accidente.",
  "Si algo no parece seguro, usted puede detener el trabajo. Avisar es cuidar a todos.",
  "Use gafas al perforar y guantes al manipular perfiles cortados.",
  "Un área ordenada evita tropiezos. Recoja recortes y tornillos antes de seguir.",
  "Protéjase del sol: gorra bajo el casco, manga larga y bloqueador.",
  "Un casi accidente también se registra. Así evitamos que le pase a otra persona.",
];

const giro = Math.floor(Math.random() * CONSEJOS.length);

/** Uno distinto cada vez que se abre la página. */
export const consejo = () => CONSEJOS[giro];
