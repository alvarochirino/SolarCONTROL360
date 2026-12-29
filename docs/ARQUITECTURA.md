# Arquitectura

```
Navegador o teléfono                      Servidor (Railway)                 PostgreSQL
┌───────────────────────────┐   HTTPS    ┌────────────────────────┐        ┌──────────────┐
│ Consola web · app Android │ ─────────► │ API Express            │ ─────► │ acceso, obra │
│ · portal del cliente      │            │ sesión → permisos →    │        │ archivos     │
│ Cola sin conexión         │ ◄───────── │ reglas → bitácora      │ ◄───── │ avisos       │
└───────────────────────────┘  en vivo   └────────────────────────┘ NOTIFY └──────────────┘
              └──────────── compartido/: las mismas reglas en ambos lados ───┘
```

## Recorrido de un guardado

1. El formulario comprueba los datos y llama a `guardar(coleccion, registro, motivo)`.
2. El cambio se ve al instante y queda en la cola del dispositivo (`frontend/src/base/sincronizacion.js`).
3. La cola se envía en orden. Sin señal, espera.
4. El servidor comprueba sesión, permiso y reglas; guarda y anota en la bitácora en una sola transacción.
5. Avisa a las demás pantallas, que leen el registro nuevo.
6. Si el servidor lo rechaza, el dispositivo vuelve al valor anterior y muestra el motivo.

Una recepción o un gasto cambian varias tablas: viajan como una sola operación (`backend/src/modulos/operaciones/`), que se guarda completa o se rechaza. Repetir el envío no duplica nada.

Si dos personas editan el mismo registro a la vez, queda lo último que llegó, igual que en el prototipo. La bitácora muestra ambos cambios.

## Web y móvil

La app Android para el técnico y el administrador (`movil/`, Expo) usa la misma API: entra con un token en lugar de una cookie, guarda datos y cola en SQLite y recibe avisos por Expo y Firebase. Lee todo lo que necesita de `/api/movil/datos`. Detalles en [APP-MOVIL.md](APP-MOVIL.md).

La web es sólo la consola de administración (y el portal del cliente): al iniciar sesión se entra directo, sin pantalla intermedia. El trabajo en obra está en la app Android; la antigua app de campo web (`/#campo`) se retiró y sus enlaces abren la consola. La consola se adapta al teléfono y abre sin conexión con lo último que se vio.

## Diferencias con el prototipo

| Prototipo | Este proyecto |
|---|---|
| Cuenta de Claude | Correo y contraseña |
| Código de usuario para asignar perfil o vincular cliente | Cuentas creadas en Configuración |
| Permisos finos sólo en la pantalla | También en el servidor |
| Bitácora escrita por el navegador | Escrita por el servidor e inalterable |
| Asistente con el consumo de cada usuario | Clave de la empresa (`ANTHROPIC_API_KEY`), sólo perfiles autorizados |
| Librerías y letra desde internet | Incluidas en la aplicación |
| Sin apertura sin conexión | La app instalada abre sin señal |

Pantallas, colores, textos y cálculos son los mismos.
