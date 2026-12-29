# Usuarios y permisos

Cada persona entra con correo y contraseña. El administrador crea las cuentas en **Configuración → Usuarios y perfiles** con una contraseña temporal; la persona elige la suya al entrar.

| Perfil | Qué hace |
|---|---|
| Administrador general | Todo, incluida la configuración. En la app móvil tiene las funciones del técnico, en todas las obras |
| Director técnico | Valida datos, diseño y techo; aprueba cómputo y cambios; cotiza |
| Supervisor de obra | Lleva la obra: inspección, compras, hitos, seguridad, pruebas y actas; responde los pedidos de material |
| Técnico instalador | App móvil, sólo en sus obras: recepción, pedidos, compras, transporte, y equipos. En la consola: jornada, seguridad, avance, fotos y cotizador |
| Responsable de seguridad | Checklist, autorización de trabajo, incidentes y capacitaciones |
| Almacén | Recepción, existencias, herramientas |
| Administración | Proyectos, compras, precios, pagos y cotizaciones |
| Consulta | Sólo lectura |
| Cliente | Sólo su portal: avance, fotos publicadas y mensajes |

En la app móvil entran Administrador, Técnico, Supervisor y Almacén: los que reciben, piden y compran material. Los demás perfiles usan la consola.

**Propietario** no es un perfil: es la cuenta creada con `ADMIN_CORREO`. Es la única que administra cuentas, ve identificaciones (CI o NIT), consulta la bitácora y borra la demostración.

## Dónde se definen

- `compartido/src/datos/roles.js`: permisos de cada perfil. Cambiarlo afecta a la interfaz y al servidor.
- `backend/src/modulos/registros/colecciones.js`: qué permiso permite escribir en cada tabla.
- `backend/src/modulos/registros/reglas/`: condiciones finas.

## Lo que controla el servidor

- Hitos: dependencias, fotos, seguridad del día y pruebas; valida o reabre el supervisor o la dirección.
- Cómputo aprobado congelado; diseño, techo y datos del PDF validados por quien corresponde. Si después se corrigen, la validación queda sin efecto.
- Compras y órdenes de cambio de a un paso y por el perfil de cada paso. Si el proveedor no entrega todo, Administración cierra el saldo o anula la orden, con su motivo.
- Autorización de trabajo sólo con el checklist cumplido y capacitaciones vigentes.
- Gastos: quien registra no paga (salvo el propietario), el monto coincide, el comprobante no se repite y lo pagado no cambia.
- Existencias por movimientos que no se editan; actas y firmas que no se modifican.
- Cierre del expediente sólo con la entrega definitiva validada, el informe de cierre y nada pendiente: gastos, herramientas, incidentes, daños, riesgos, observaciones, compras y cambios.
- Expediente cerrado sin cambios hasta que un administrador lo reabra. Sólo se admite confirmar un pago ya hecho.
- Códigos de proyecto, números de cotización y series de equipos que no se repiten.
- Un usuario con proyectos asignados no recibe los demás. Un técnico recibe sólo los de su perfil y aquellos en cuya cuadrilla está; si no tiene ninguno, no ve obras.
- Un técnico compra con un pedido autorizado y dentro de su monto, o por debajo del monto de compra directa de Configuración.
- Un técnico no recibe montos ni respaldos de gastos de otras personas.
- Un mismo recibo no se registra dos veces.

El resto de las comprobaciones (campos obligatorios, avisos) está en los formularios, como en el prototipo.

**Límite conocido:** la calculadora de campo funciona sin conexión, así que el técnico recibe en su dispositivo los costos con los que calcula, aunque la pantalla no se los muestra. Para evitarlo hay que calcular en el servidor y perder el uso sin señal.
