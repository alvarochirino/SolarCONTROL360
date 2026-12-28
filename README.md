# SOLARCONTROL 360

Control integral de obras solares residenciales de ARQPLAN Solar: consola web para la oficina, app Android para el técnico y portal para el cliente.

## Empezar en la computadora

Hace falta [Node.js 22](https://nodejs.org) o superior y [Docker Desktop](https://www.docker.com/products/docker-desktop/) (o un PostgreSQL 15 o superior ya instalado).

```bash
cp .env.example .env        # en Windows: copy .env.example .env
docker compose up -d        # levanta PostgreSQL
npm install
npm run dev
```

Abrir <http://localhost:5173>. La primera vez se crean las tablas, el administrador y los datos ficticios.

| Quién | Correo | Contraseña |
|---|---|---|
| Administrador y propietario | `admin@arqplansolar.local` | la de `ADMIN_CLAVE` en `.env` |
| Usuarios de prueba, uno por perfil | `director@demo.sc360`, `supervisor@…`, `tecnico@…`, `seguridad@…`, `almacen@…`, `administracion@…`, `consulta@…`, `cliente@…` | la de `DEMO_CLAVE` en `.env` |

## Carpetas

```
solarcontrol360/
├── compartido/          Reglas de negocio puras (las usan el frontend y el backend)
│   └── src/datos/       Materiales, 25 hitos, seguridad, pruebas y perfiles
├── backend/             API, usuarios, permisos y archivos (Node.js + Express)
│   └── src/modulos/     Un módulo por tema; registros/reglas/ tiene los controles al guardar
├── frontend/            Interfaz (JavaScript + Vite)
│   ├── public/          Imágenes, app instalable y trabajo sin conexión
│   └── src/
│       ├── api/         Única puerta al servidor
│       ├── base/        Formularios, guardado sin conexión, fotos, permisos
│       ├── servicios/   Cálculos sobre los datos de una obra
│       ├── formularios/ Un archivo por tema
│       ├── web/         Consola de oficina: vistas/ y expediente/ (pestañas de la obra)
│       ├── movil/       App de campo del instalador
│       ├── modulos/     Gastos y pagos, cotizador, documentos, noticias
│       ├── demo/        Generador de viviendas ficticias
│       └── estilos/     Colores en base.css; un archivo por zona
├── base-de-datos/       migraciones/ (estructura) y semillas/ (contenido inicial y ficticio)
├── movil/               App Android del técnico (Expo); tiene su propio npm install
└── docs/                Arquitectura, base de datos, usuarios, Railway y guía de cambios
```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Backend y frontend con recarga automática |
| `npm run build` y `npm start` | Versión de producción en un solo puerto (3000) |
| `npm test` | Pruebas de reglas. Las de la API piden `BASE_PRUEBAS` (ver `backend/test/`) |
| `npm run test:movil` | Pruebas de la app móvil |
| `npm run revisar` | Busca errores de código |
| `npm run bd:migrar` | Aplica migraciones pendientes |
| `npm run bd:demo` | Carga los datos ficticios si no hay proyectos |
| `npm run usuario:clave -- correo` | Contraseña temporal para quien la perdió |

## Documentación

- [Desplegar en Railway](docs/DESPLIEGUE-RAILWAY.md)
- [Guía de cambios: dónde tocar para cada cosa](docs/GUIA-DE-CAMBIOS.md)
- [Usuarios y permisos](docs/USUARIOS-Y-PERMISOS.md)
- [Base de datos](docs/BASE-DE-DATOS.md)
- [Arquitectura y diferencias con el prototipo](docs/ARQUITECTURA.md)
- [App móvil del técnico: instalar y mantener](docs/APP-MOVIL.md) y [casos de uso](docs/APP-MOVIL-CASOS-DE-USO.md)

> El repositorio debe ser **privado**: `base-de-datos/semillas/base/comercial.json` contiene precios de proveedor y márgenes.
