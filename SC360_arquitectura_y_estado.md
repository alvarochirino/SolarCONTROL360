# SOLARCONTROL 360 · arquitectura y estado (23/12/2026)

Plataforma: artefacto «SOLARCONTROL 360» (código en `index.html` y `js/`). Relación con ASMS 1.0: ASMS lleva clientes, contratos y cobranzas; SOLARCONTROL 360 lleva la obra. Los proyectos pasan de ASMS con *Proyectos → Traer desde ASMS* (respaldo JSON).

## Archivos
| Archivo | Contenido |
|---|---|
| js/datos.js | Catálogo base (materiales y fórmulas), 25 hitos y dependencias, checklist, pruebas, actas, perfiles |
| js/nucleo.js | Evaluador de fórmulas, tres fuentes (proyecto, inspección, diseño), cómputo, presupuesto, comprobaciones, compuertas de hitos, estado deducido. Se prueba en Node |
| js/base.js | Guardado con cola en el dispositivo, fotos con EXIF y SHA-256, permisos, formularios |
| js/obra.js | Formularios y reglas de cada módulo |
| js/documentos.js | Excel de 16 hojas, PDF, lectura del PDF de la CRE, códigos QR, asistente, respaldo |
| js/campo.js | App de campo del instalador (`#campo`): siguiente paso guiado, etapas, cámara, escáner de series, recepción, observaciones, perfil y mensajes de seguridad |
| js/gastos.js | Gastos de obra: compra y uso de materiales con respaldo, orden de transporte, QR de cobro por proyecto, pagos de la oficina (`#pagos`) y aviso al instalador (`#campo-gastos`) |
| js/predim.js | Motor de predimensionamiento (sin pantalla, se prueba en Node): parte de factura, techo, paneles, inversor o monto |
| js/cotizar.js | Calculadora de campo (`#campo-estimar`) y Cotizador de oficina (`#cotizador`) |
| js/noticias.js | Portal de noticias (`#noticias`): documento `noticias/portada`, búsqueda web con IA |
| img/ | Logo de ARQPLAN Solar, mascota guía y fondos propios (amanecer, día, noche) |
| js/app.js · js/demo.js | Pantallas, portal del cliente · seis viviendas ficticias |

## Reglas que bloquean
- Datos del PDF: sin validación profesional no se cierra el hito 1.
- Techo: con dudas estructurales no habilita el montaje sin validación, registro y documento de respaldo.
- Cómputo: no se aprueba sin diseño aprobado, con líneas sin sustento o sin precio. Aprobado queda congelado; se cambia con versión nueva u orden de cambio.
- Hitos: dependencias, fotos obligatorias, autorización de seguridad del día y LOTO según riesgo; valida el supervisor.
- Seguridad: no se autoriza con puntos críticos incumplidos ni con personal sin capacitación vigente.
- Puesta en marcha con red: exige la referencia de autorización de la distribuidora y pruebas conformes.
- Cambios que afectan el diseño: sin aprobación técnica (y regulatoria si corresponde) detienen conexionado, pruebas y marcha.
- Entregas: acta firmada por cliente y supervisor; la definitiva, sin observaciones abiertas.

## Supuestos por revisar (director técnico)
Catálogo ajustado el 24/12/2026 a la lista estándar UAGRM (ver `revision_lista_materiales_UAGRM.md`): caja cada 6 m, dos codos por caja, manta de 33 cm por apoyo, 30 apoyos por litro de impermeabilizante. Dos datos nuevos: material de la correa y método de puesta a tierra de paneles. Desperdicios de 0 a 5 %, criterios DC/AC 1,3 y caídas de 1,5 %. Pesos de hitos iguales por defecto. Ningún precio cargado.

## Acceso
Todo lo interno: sólo Editores y propietario. Perfiles (`staff`): sólo escribe el propietario. Identificaciones: propietario y quien registró. Portal: cada cliente sólo el suyo. El perfil fino (técnico, almacén, etc.) se controla en la interfaz: pasa al servidor en la VPS.

## Acceso y app de campo (23/12/2026)
- La pantalla de acceso identifica a la persona por su cuenta de Claude y muestra su perfil. No hay clave propia: llega con la VPS.
- El Técnico instalador entra directo a la app de campo. Se le agregó el permiso de recepción de materiales.
- En Configuración, cada usuario se une con su ficha de personal: de ahí salen su nombre y sus capacitaciones.
- Los beneficios laborales por perfil los carga la empresa en Configuración.
- Los mensajes de seguridad son recordatorios generales y debe revisarlos el responsable de seguridad.

## Datos de demostración (cargados el 23/12/2026)
Seis viviendas ficticias con clientes, precios, series, firmas y fotos ilustradas inventados. No usar sus precios ni rendimientos como referencia. Se borran con *Configuración → Quitar demostración*.

| Código | Caso | Etapa |
|---|---|---|
| SC-DEMO-001 | Rojas, Equipetrol, 5,5 kWp on-grid | Montaje de paneles en curso |
| SC-DEMO-002 | Méndez, Urubó, 8,8 kWp híbrido | Inspeccionada, con dudas estructurales sin validar |
| SC-DEMO-003 | Suárez, Plan Tres Mil, 3,3 kWp on-grid | Compras, con un panel recibido roto |
| SC-DEMO-004 | Vaca, Montero, 6,6 kWp híbrido | Entrega provisional con observaciones |
| SC-DEMO-005 | Chávez, Samaipata, 4,4 kWp off-grid | Cerrada con todas sus actas |
| SC-DEMO-006 | Justiniano, Buena Vista, 4,4 kWp on-grid | Documentación por validar |

El tablero muestra el presupuesto aprobado original; el expediente suma las órdenes de cambio aprobadas.

## Gastos, transporte y pago por QR (24/12/2026)
- Flujo: el instalador registra con respaldo y QR → la oficina revisa en *Pagos*, paga en la app de su banco y guarda el comprobante → el instalador ve «Pago efectuado» y confirma. La oficina también puede devolver el gasto y el instalador puede reclamar un pago que no llegó.
- Transporte: orden (carga, ruta, transportista, costo) → entrega con recibo → pago. También admite pago por adelantado.
- Estados de `gastos`: ORDEN, ENVIADO, OBSERVADO, PAGADO, RECLAMO, CONFIRMADO, REGISTRADO (uso, sin pago), ANULADO. `qrs`: un QR predeterminado por proyecto; admite otros de proveedores y transportistas.
- Existencias: la compra suma a la obra o al almacén; el uso desde almacén lo descuenta. Si la compra es de una orden de compra, el ingreso se hace en la recepción y aquí sólo el pago. Corregir o anular revierte los movimientos.
- Controles: respaldo y comprobante no se repiten; el monto pagado debe coincidir; quien registra no paga (salvo el propietario); alerta en el primer pago a un QR, imagen repetida o precio 20 % sobre el catálogo; la obra no se cierra con gastos sin resolver.
- Permisos nuevos: `gasto` (Técnico, Supervisor, Almacén, Director) y `pagar` (Administración, Administrador).
- La plataforma no mueve dinero ni se conecta al banco. Los avisos llegan con la app abierta; fuera de ella, por WhatsApp.

## Predimensionador y cotizador (26/12/2026)
- Flujo: el técnico calcula en campo → *Enviar a la oficina* → el Cotizador lo abre, afina y emite la cotización (`COT-AAAA-NNN`, con versiones) → PDF del cliente sin costos, Excel interno con costos → *Crear proyecto* pasa las variables al expediente.
- Colección `estimaciones`. Permisos: `estimar` (Director, Supervisor, Técnico, Administración) y `cotizar` (Director, Administración).
- Costos, márgenes, lista de inversores, tipo de cambio y radiación: documento `config/comercial`, legible sólo por Editores y propietario. No están en el código, porque el artefacto es público. La separación entre técnico y administración sigue siendo de interfaz.
- Reglas de precio: las de `cotizacion_gd.py` (22 % productos, 20 % servicios, 5 % imprevistos, factura ÷ 0,84). Si el catálogo tiene precio para toda una partida, reemplaza al costo estimado.
- Validación: contra las cotizaciones reales de 4, 6 y 12 paneles, −0,3 %, +0,9 % y 0 %. No es una prueba independiente: las partidas se calibraron con esas mismas cotizaciones. Facturas de 337 y 365 kWh: diferencia menor a Bs 0,10.
- Por comprobar: radiación del predio (PVGIS o NASA POWER), tipo de cambio 11,84, inversor on-grid de 3 kW (USD 450 de referencia) y costos de sistemas trifásicos o mayores a 12 paneles.
- El resultado es preliminar: no reemplaza inspección, fichas técnicas ni firma del ingeniero.

## Versión en código propio (28/12/2026)
- Entregada como `solarcontrol360.zip`: `compartido/` (reglas), `backend/` (Node.js y Express), `frontend/` (JavaScript y Vite; consola web y app de campo), `base-de-datos/` (PostgreSQL: migraciones y semillas) y `docs/`. Pensada para Railway con `Dockerfile`.
- Reemplaza la cuenta de Claude por correo y contraseña. Los permisos por perfil y las reglas críticas se comprueban también en el servidor; la bitácora es inalterable y la app instalada abre sin señal.
- Incluye los datos ficticios del prototipo y un usuario de prueba por perfil.
- Comparada con el prototipo en 150 pantallas. No se probó un despliegue real en Railway ni un teléfono físico.
- Railway retira `railway.json`: se usa `.railway/railway.ts` o la configuración desde su página.
- El repositorio debe ser privado: contiene precios de proveedor y márgenes.
- Desde aquí hay dos versiones: un cambio en el artefacto no pasa solo al código, ni al revés.

## Revisión del proceso completo (28/12/2026)
- Hitos: el conexionado espera a las baterías (si las hay); la entrega provisional espera a la recepción de equipos y al monitoreo. Antes esos tres hitos no detenían nada.
- La entrega definitiva exige que sigan vigentes la validación de los datos, el diseño y el cómputo.
- Compras: se puede cerrar el saldo de una orden incompleta o anularla; lo que falta vuelve a estar disponible para pedirse.
- El servidor comprueba el cierre del expediente, los pagos, las validaciones y los códigos repetidos.
- Instalación aislada (off-grid): el hito 1 acepta plano o unifilar en lugar del proyecto presentado a la CRE.
- Quitar la demostración borra también los movimientos de almacén hechos al probar en esas obras.
- Prueba nueva: `backend/test/proceso.test.js` recorre una obra híbrida desde el alta hasta el cierre, cada paso con su perfil.

## Pendiente para la VPS (lista original; lo resuelto está en la sección anterior)
API REST (NestJS recomendado, igual que SMARTCAT), PostgreSQL (esquema `obra` junto a `solar` de ASMS), app Android instalable con apertura sin conexión, GPS directo, avisos push, mapa con cartografía, bitácora inmutable y permisos por perfil en el servidor. El respaldo JSON contiene todas las colecciones para migrar.
