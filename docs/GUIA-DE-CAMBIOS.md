# Guía de cambios

| Quiero cambiar… | Archivo |
|---|---|
| Colores | `frontend/src/estilos/base.css` (variables `--az`, `--ve`, `--sol`…) |
| Logo y fondos | `frontend/public/img/` |
| Menú de la consola | `frontend/src/web/navegacion.js` |
| Una pantalla del menú | `frontend/src/web/vistas/` |
| Una pestaña de la obra | `frontend/src/web/expediente/` |
| Una pantalla del instalador | `frontend/src/movil/vistas.js` |
| Mensajes de seguridad | `frontend/src/movil/mensajes.js` |
| Un formulario | `frontend/src/formularios/` o `frontend/src/modulos/` |
| Materiales y fórmulas de partida | `compartido/src/datos/catalogo.js` |
| Hitos, dependencias y fotos exigidas | `compartido/src/datos/hitos.js` |
| Condiciones para iniciar o validar un hito | `bloqueosInicio` y `bloqueosCierre` en `compartido/src/nucleo.js` |
| Condiciones para cerrar el expediente | `bloqueosCierreObra` en `compartido/src/expediente.js` |
| Cálculo del cotizador | `compartido/src/predim.js` |
| Permisos de un perfil | `compartido/src/datos/roles.js` |
| Reglas de pago | `backend/src/modulos/registros/reglas/gastos.js` |
| Textos y contenido de las actas | `frontend/src/modulos/documentos/pdf.js` |

Precios, márgenes, parámetros, teléfonos y pesos de hitos se cambian desde la aplicación, sin tocar código.

## Nombres cortos que conviene conocer

| Nombre | Qué es |
|---|---|
| `F.nombre = (…) => ({ titulo, campos, guardar })` | Un formulario. Se abre con `data-form="nombre"` |
| `A.nombre = (…) => {}` | Una acción. Se ejecuta con `data-acc="nombre"` |
| `V.nombre`, `P.nombre` | Pantalla del menú y pestaña del expediente: devuelven HTML |
| `L("gastos")`, `G("gastos", id)`, `De("gastos", proyectoId)` | Todos, uno, o los de un proyecto |
| `S` | Estado: usuario, perfil, datos en memoria |
| `esc(texto)` | Obligatorio al mostrar cualquier dato en HTML |

## Agregar una colección (tabla) nueva

1. Migración con la tabla, copiando una de `002_obra.sql`.
2. Nombre en `COLS` (`frontend/src/base/estado.js`).
3. Permisos en `backend/src/modulos/registros/colecciones.js` y, si hace falta, una regla en `reglas/`.
4. Formulario y pantalla.

## Antes de subir un cambio

`npm run revisar`, `npm test` y `npm run build`.
