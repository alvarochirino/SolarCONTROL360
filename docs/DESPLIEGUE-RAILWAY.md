# Desplegar en Railway

Railway construye el `Dockerfile` por su cuenta. Quedan dos servicios: la aplicación y PostgreSQL.

## Desde la página de Railway

1. Subir el proyecto a un repositorio **privado** de GitHub.
2. En Railway: **New Project → Deploy from GitHub repo** y elegir el repositorio.
3. En el mismo proyecto: **Create → Database → PostgreSQL**.
4. En el servicio de la aplicación, pestaña **Variables**:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `ADMIN_CORREO` | su correo |
| `ADMIN_CLAVE` | una contraseña propia de 10 caracteres o más |
| `ADMIN_NOMBRE` | `Arq. Alvaro Chirino` |
| `CARGAR_DEMO` | `si` para ver los datos ficticios; `no` para empezar vacío |
| `DEMO_CLAVE` | contraseña de los usuarios de prueba. Vacío = no se crean |
| `ANTHROPIC_API_KEY` | opcional: habilita el asistente y la búsqueda de noticias. Tiene costo por uso |
| `EXPO_ACCESS_TOKEN` | opcional: sólo si en Expo se activa la seguridad reforzada de avisos |

5. **Settings → Networking → Generate Domain**. Si pide el puerto, es el que muestra el registro de arranque.
6. **Settings → Deploy → Healthcheck Path**: `/api/salud`.
7. Abrir el dominio y entrar con el administrador.

No definir `PORT`: lo asigna Railway.

## Como código (opcional)

`.railway/railway.ts` describe lo mismo con el formato vigente de Railway. No se incluye `railway.json` porque Railway lo está retirando. Cambiar `USUARIO/solarcontrol360` por su repositorio y seguir las instrucciones del propio archivo.

## Antes de usarlo con obras reales

- Entrar como administrador y usar **Configuración → Quitar demostración**. También borra los usuarios de prueba.
- Activar las copias de seguridad de PostgreSQL en Railway y probar una restauración. Además, **Reportes → Respaldo** descarga los registros en JSON (sin las fotos).
- Cargar los teléfonos de emergencia por zona: vienen vacíos a propósito.
- Revisar en el Cotizador el tipo de cambio, los inversores de referencia y la radiación.

- Asignar cada técnico a la cuadrilla de sus obras y fijar el monto de compra directa en **Configuración**.
- Generar la app Android con esta dirección: [APP-MOVIL.md](APP-MOVIL.md).

## Fotos y espacio

Las fotos se guardan en PostgreSQL. Es lo más simple y entran en la misma copia de seguridad. Cuando pesen demasiado, crear un volumen montado en `/datos` y definir `ALMACEN_ARCHIVOS=disco`, `CARPETA_ARCHIVOS=/datos` y `RAILWAY_RUN_UID=0`. Hacerlo antes de tener datos reales: lo ya guardado en la base se sigue leyendo, pero lo nuevo queda en el volumen y necesita su propia copia. Con volumen, usar una sola copia del servidor.

## Actualizaciones

Cada `git push` a la rama principal vuelve a desplegar. Las migraciones nuevas se aplican solas al arrancar.

## Si algo falla

| Mensaje en el registro | Solución |
|---|---|
| `Falta DATABASE_URL` | Falta la variable del paso 4 |
| `No se puede crear el primer administrador` | Falta `ADMIN_CORREO` o la contraseña es corta |
| Olvidó la contraseña del administrador | `npm run usuario:clave -- correo` en la computadora, con la `DATABASE_PUBLIC_URL` de Railway como `DATABASE_URL` y `PGSSL=require` en `.env` |
