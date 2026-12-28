# Base de datos

PostgreSQL, dos esquemas. La estructura está en `base-de-datos/migraciones/`.

- **acceso**: `usuarios`, `sesiones`, `dispositivos` (teléfonos que reciben avisos).
- **obra**: una tabla por entidad.

```
acceso.usuarios ─┬─ obra.staff (perfil)          obra.catalogo    obra.config
                 ├─ obra.portal  (cliente)       obra.movimientos (existencias)
                 └─ obra.entrada (mensajes)      obra.personal    obra.estimaciones
                                                 obra.noticias    obra.bitacora
obra.proyectos
 ├─ extracciones · inspecciones · computos        (uno por proyecto)
 ├─ hitos · jornadas · herramientas · equipos
 ├─ compras · pedidos · gastos · qrs
 ├─ seguridad · loto · incidentes · danos · preventivos
 ├─ cambios · pruebas · actas · observaciones · ia
 └─ fotos · documentos ─── obra.archivos          (contenido de fotos y PDF)
```

## Cómo se guarda un registro

Cada tabla tiene la columna `datos` con el registro completo, tal como lo usa la aplicación, y columnas que PostgreSQL calcula a partir de ella (`proyecto_id`, `estado`, `fecha`, `codigo`…) para buscar, relacionar y hacer reportes. Se conservó la forma del prototipo para no alterar la lógica.

- Un campo nuevo en un formulario **no** necesita migración.
- Buscar, relacionar o reportar por ese campo **sí**: una migración con `ALTER TABLE … ADD COLUMN … GENERATED ALWAYS AS (datos ->> 'campo') STORED`.

## Migraciones

Archivos SQL numerados que se aplican una vez, al arrancar. Nunca modificar uno ya desplegado: crear el siguiente, por ejemplo `006_garantias.sql`.

## Vistas para reportes

`obra.v_existencias`, `obra.v_hitos_por_proyecto` y `obra.v_gastos` sirven para Excel, Power BI o Metabase.

## Bitácora

La escribe el servidor junto con cada cambio. La base rechaza modificarla o borrarla.

## Semillas

- `semillas/base/`: precios y márgenes, y noticias. Se cargan siempre en una base nueva.
- `semillas/demo/`: las seis viviendas ficticias del prototipo, con sus fotos, actas y pagos. Se cargan si `CARGAR_DEMO=si` y la base es nueva.
