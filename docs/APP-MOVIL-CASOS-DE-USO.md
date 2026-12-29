# App móvil de obra · casos de uso

Definidos el 28/12/2026. **La etapa 1 está programada** en `movil/`; para instalarla, ver [APP-MOVIL.md](APP-MOVIL.md). Usuarios: **Técnico instalador** (sus obras) y **Administrador general** (todas, con las mismas funciones). Plataforma: Android.

## Principio

La app móvil y la web son el mismo sistema: misma base de datos, misma API, mismas cuentas y mismas reglas (`compartido/`). Lo que el técnico registra en el teléfono aparece en la consola de la oficina, y al revés. La app reemplaza a la app de campo web, que se retiró el 29/12/2026: la web es sólo la consola de administración.

## Etapa 1 · Recepción, pedidos, compras y transporte (hecha)

### CU-01 Entrar y elegir la obra

- Correo y contraseña de la web. La sesión queda guardada en el teléfono.
- Ve sus obras, el siguiente paso y lo que falta enviar.

### CU-02 y CU-03 Levantamiento: contar y recibir una orden de compra

1. La oficina emite la orden y el técnico la ve en _Por recibir_.
2. Cuenta por material lo bueno y lo dañado, anota factura y toma fotos.
3. Escanea las series de paneles, inversor y baterías.
4. El resultado (total, parcial o rechazo) sale del conteo. Si hay diferencias, debe describirlas.

- **En la web:** pestaña _Compras_, existencias y _Equipos_. Con todo recibido se puede cerrar el hito 7.
- La recepción se guarda completa o no se guarda. Si dos personas reciben la misma orden, la segunda sólo puede registrar lo que falta.

### CU-04 Registrar equipos por código

- Lectura continua de código de barras o QR con la cámara; también a mano.
- Avisa si la serie ya existe. El servidor rechaza las repetidas.
- **En la web:** pestaña _Equipos_.

### CU-05 Pedir material

1. El técnico indica qué falta, cuánto, para cuándo y por qué. Puede adjuntar una foto.
2. El supervisor decide: sale del almacén, lo compra la oficina o lo compra el técnico.
3. Si lo compra el técnico, se fija un monto máximo.
4. El técnico recibe el aviso con la decisión.

- **En la web:** bandeja de pedidos en _Compras_.
- También se puede pedir desde la consola.

### CU-06 Registrar una compra con su recibo

1. Foto de la factura o recibo, número, fecha, proveedor y materiales con precio.
2. Indica si quedó en la obra o en el almacén.
3. Indica quién pagó: el técnico (pide reposición) o falta pagarle al proveedor.
4. Elige el QR de cobro y envía.

- **En la web:** pantalla _Pagos_, existencias y gastos de la obra.
- **Reglas:** el mismo recibo no se registra dos veces. Una compra necesita un pedido autorizado y no puede superar su monto; por debajo del monto que fija la oficina, se compra directo.

### CU-07 Transporte y entrega

1. Crea la orden: carga, ruta, transportista, vehículo, flete y extras.
2. Se paga al entregar o por adelantado, al transportista o como reposición al técnico.
3. Al llegar registra recibo, estado de la carga, costo final y fotos.

- Si el costo cambió, explica el motivo. Si hubo daños, se crea una observación para el supervisor.
- **En la web:** _Pagos_ y pestaña _Gastos_.

### CU-08 Cobrar

- Guarda su QR una vez por obra.
- Ve cada gasto: por pagar, por corregir, pagado.
- Al recibir el pago lo confirma; si no llegó, reclama. Si la oficina devuelve el gasto, lo corrige.

### CU-09 Trabajar sin señal

- Todo lo anterior se guarda en el teléfono y se envía en orden al volver la señal, con las fotos.
- Si el servidor rechaza algo, el técnico ve el motivo y puede corregir sin volver a escribir todo.
- No se puede salir de la cuenta con envíos pendientes sin una advertencia.

### CU-10 Recibir avisos

| Aviso al técnico                    | Abre          |
| ----------------------------------- | ------------- |
| Hay una orden de compra por recibir | CU-03         |
| Respondieron su pedido de material  | CU-05         |
| La oficina pidió corregir un gasto  | CU-06 o CU-07 |
| Le pagaron un gasto                 | CU-08         |
| Le asignaron una obra               | CU-01         |

- El aviso no muestra montos ni datos del cliente en la pantalla bloqueada.
- Si el aviso no llega, la información igual está en _Inicio_: la notificación no es la única vía.

## Etapa 2 · Trabajo diario en obra

| Caso                                                                               | En la web                                    |
| ---------------------------------------------------------------------------------- | -------------------------------------------- |
| CU-11 Jornada: ingreso, presentes y cierre                                         | _Cuadrilla_                                  |
| CU-12 Revisión de seguridad y bloqueo eléctrico; aviso cuando autorizan el trabajo | _Seguridad_                                  |
| CU-13 Empezar y terminar etapas, con sus fotos; aviso si reabren una               | _Avance_                                     |
| CU-14 Fotografías de obra                                                          | _Fotos_                                      |
| CU-15 Material usado                                                               | _Gastos_                                     |
| CU-16 Observación, incidente, daño e imprevisto                                    | _Actas_, _Seguridad_, _Daños_, _Imprevistos_ |

## Etapa 3 · Complementos

| Caso                                                 | En la web              |
| ---------------------------------------------------- | ---------------------- |
| CU-17 Pruebas eléctricas (hoy sin pantalla de campo) | _Pruebas_              |
| CU-18 Calcular un sistema y enviarlo a la oficina    | _Cotizador_            |
| CU-19 Mi perfil, habilitaciones, consejos y noticias | _Personal_, _Noticias_ |

Hasta terminar las etapas 2 y 3, esos casos se hacen en la consola web, que se adapta al teléfono.

## Lo que queda fuera de la app del técnico

Pagar, aprobar compras o presupuestos, validar hitos, autorizar trabajos, emitir cotizaciones y cerrar expedientes.

## Decisiones

1. El técnico necesita autorización para comprar, con monto máximo. Por debajo de un monto menor que fija la oficina (_Configuración → Compras en obra_), compra directo.
2. «Levantamiento» es la recepción y el conteo de equipos y materiales. La inspección del inmueble sigue en la consola.
3. Cada técnico ve sólo sus obras: las de su perfil y aquellas en cuya cuadrilla está.
4. El administrador usa la app con las funciones del técnico, en todas las obras y sin límite de compra. Aprobar pedidos y pagar sigue en la consola.

## Por tener en cuenta

- Android exigirá la verificación del desarrollador también para las APK instaladas fuera de Play Store; Google la extiende al resto del mundo desde 2027. Conviene registrar la empresa y confirmar la fecha para Bolivia.
