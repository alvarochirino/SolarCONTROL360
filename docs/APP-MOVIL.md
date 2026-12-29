# App móvil de obra: probar, instalar y mantener

App Android hecha con Expo, en `movil/`. Usa el mismo servidor, las mismas cuentas y las mismas reglas que la web (`compartido/`). Los casos de uso están en [APP-MOVIL-CASOS-DE-USO.md](APP-MOVIL-CASOS-DE-USO.md).

## Antes de generar el APK

1. **Servidor publicado con HTTPS** (ver [DESPLIEGUE-RAILWAY.md](DESPLIEGUE-RAILWAY.md)). La app normal no acepta direcciones `http://`.
2. **Cuenta de Expo** de la empresa: <https://expo.dev>.
3. Crear el proyecto en Expo y completar `movil/proyecto.json`:

| Dato       | Qué es                                                         |
| ---------- | -------------------------------------------------------------- |
| `cuenta`   | nombre de la cuenta de Expo                                    |
| `idExpo`   | identificador del proyecto (Project ID, en la página de Expo)  |
| `servidor` | dirección del sistema, por ejemplo `https://obras.empresa.com` |

El técnico no escribe la dirección: viene en la app. Si hace falta, puede cambiarla al entrar.

## Generar e instalar

```bash
cd movil
npm install
npm run apk
```

Al terminar, Expo muestra un enlace y un QR. En el teléfono: abrir el enlace, descargar y permitir «instalar apps desconocidas». La primera vez Expo ofrece crear la llave de firma: aceptar y **conservar la cuenta**, porque sin esa llave no se pueden publicar actualizaciones sobre la misma app.

Sólo se envían a Expo `movil/` y `compartido/` (`.easignore`). Los precios de `base-de-datos/` no salen de la computadora.

`npm run apk:pruebas` genera otra app, «SolarControl Pruebas», que se instala al lado y acepta un servidor `http://` de la red local.

## Notificaciones (Firebase)

Sin este paso la app funciona completa, pero los avisos sólo se ven al abrirla.

1. En <https://console.firebase.google.com> crear un proyecto y agregar una app Android con el nombre `bo.arqplansolar.sc360`.
2. Descargar `google-services.json` y guardarlo en `movil/`.
3. En Firebase, _Configuración → Cuentas de servicio_, generar una clave privada. Subirla con `npx eas-cli credentials` (Android → Push Notifications → FCM V1). Esa clave es **secreta**: no guardarla en el proyecto.
4. Volver a generar el APK.

Opcional: si en Expo se activa la seguridad reforzada de avisos, definir `EXPO_ACCESS_TOKEN` en el servidor.

| Aviso                     | Cuándo                                          |
| ------------------------- | ----------------------------------------------- |
| Materiales por recibir    | La oficina emite una orden de compra            |
| Respondieron su pedido    | Se decide de dónde sale el material             |
| Falta corregir un gasto   | La oficina devuelve un gasto                    |
| Pago efectuado            | La oficina registra el pago                     |
| Tiene una obra asignada   | Lo agregan a la cuadrilla o a la obra           |

El texto no lleva montos, clientes ni direcciones, porque se ve con la pantalla bloqueada.

## En la oficina

- **Asignar obras:** en el proyecto, _Cuadrilla asignada_. La cuenta del técnico debe tener elegida su ficha de personal. Un técnico sin obras no ve ninguna; el administrador ve todas sin asignarse.
- **Monto de compra directa:** _Configuración → Compras en obra_. Con 0, toda compra necesita un pedido autorizado.
- **Responder pedidos:** _Compras → Pedidos de la obra_.

## Cómo está hecha

| Archivo               | Qué hace                                                               |
| --------------------- | ---------------------------------------------------------------------- |
| `app/`                | Pantallas; cada archivo es una ruta                                    |
| `src/motor.js`        | Datos guardados, cola de envío, rechazos y sesión. Sin Expo ni React   |
| `src/reglas.js`       | Arma y comprueba cada registro, igual que la web                       |
| `src/almacen.js`      | SQLite; la sesión, cifrada en el teléfono                              |
| `src/archivos.js`     | Reduce, guarda y sube fotos y PDF                                      |
| `src/avisos.js`       | Notificaciones                                                         |
| `*.web.js`            | Reemplazos para probar en el navegador de una computadora              |

- Los envíos salen en orden. Si el servidor rechaza uno, los demás siguen y ése queda en _Inicio → No se guardaron_, con lo escrito, para corregirlo.
- Lo escrito en un formulario se conserva aunque se cierre la app.
- Cada persona tiene su propia cola en un teléfono compartido.

## Publicar una versión nueva

Cambiar `version` en `movil/app.config.js` y repetir `npm run apk`. Se instala encima y conserva los datos. Desplegar primero el servidor y después la app.

Pruebas: `npm run test:movil` desde la carpeta principal y `npm run diagnostico` en `movil/`.
