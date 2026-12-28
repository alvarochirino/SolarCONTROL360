-- Obra: una tabla por entidad.
-- «datos» guarda el registro completo tal como lo usa la aplicación (json y no jsonb: conserva el orden de los
-- campos, del que depende la huella de las actas). Las demás columnas se generan solas a partir
-- de «datos»: sirven para buscar, relacionar y hacer reportes, y no se pueden desincronizar.
-- Para agregar un campo a una pantalla no hace falta migración; para buscar o relacionar por él, sí.

CREATE TABLE obra.proyectos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  codigo       text GENERATED ALWAYS AS (nullif(datos ->> 'codigo', '')) STORED,
  cliente      text GENERATED ALWAYS AS (nullif(datos ->> 'cliente', '')) STORED,
  tipo         text GENERATED ALWAYS AS (nullif(datos ->> 'tipo', '')) STORED,
  municipio    text GENERATED ALWAYS AS (nullif(datos ->> 'municipio', '')) STORED,
  cliente_uid  text GENERATED ALWAYS AS (nullif(datos ->> 'clienteUid', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.proyectos IS 'Expediente de cada vivienda';

CREATE TABLE obra.config (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.config IS 'Parámetros generales (general) y precios y márgenes (comercial)';

CREATE TABLE obra.staff (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  rol          text GENERATED ALWAYS AS (nullif(datos ->> 'rol', '')) STORED,
  persona_id   text GENERATED ALWAYS AS (nullif(datos ->> 'persona', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.staff IS 'Perfil de cada usuario del equipo; el id es el del usuario';

CREATE TABLE obra.extracciones (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.extracciones IS 'Datos leídos del proyecto presentado y su validación';
CREATE INDEX extracciones_proyecto ON obra.extracciones (proyecto_id);

CREATE TABLE obra.inspecciones (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.inspecciones IS 'Inspección general, auditoría de techo y sombras';
CREATE INDEX inspecciones_proyecto ON obra.inspecciones (proyecto_id);

CREATE TABLE obra.computos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.computos IS 'Diseño definitivo, cómputo de materiales y versiones';
CREATE INDEX computos_proyecto ON obra.computos (proyecto_id);

CREATE TABLE obra.catalogo (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  categoria    text GENERATED ALWAYS AS (nullif(datos ->> 'cat', '')) STORED,
  proveedor    text GENERATED ALWAYS AS (nullif(datos ->> 'proveedor', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.catalogo IS 'Cambios y altas sobre el catálogo base';

CREATE TABLE obra.movimientos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  material     text GENERATED ALWAYS AS (nullif(datos ->> 'cod', '')) STORED,
  destino      text GENERATED ALWAYS AS (nullif(datos ->> 'destino', '')) STORED,
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  referencia   text GENERATED ALWAYS AS (nullif(datos ->> 'ref', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.movimientos IS 'Existencias: cada entrada o salida es una fila; nunca se editan';

CREATE TABLE obra.compras (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  codigo       text GENERATED ALWAYS AS (nullif(datos ->> 'codigo', '')) STORED,
  proveedor    text GENERATED ALWAYS AS (nullif(datos ->> 'proveedor', '')) STORED,
  oc           text GENERATED ALWAYS AS (nullif(datos ->> 'oc', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.compras IS 'Solicitudes, cotizaciones, órdenes y recepciones';
CREATE INDEX compras_proyecto ON obra.compras (proyecto_id);

CREATE TABLE obra.equipos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  tipo         text GENERATED ALWAYS AS (nullif(datos ->> 'tipo', '')) STORED,
  serie        text GENERATED ALWAYS AS (nullif(datos ->> 'serie', '')) STORED,
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.equipos IS 'Paneles, inversores y baterías con su serie';
CREATE INDEX equipos_proyecto ON obra.equipos (proyecto_id);

CREATE TABLE obra.hitos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  inicio       text GENERATED ALWAYS AS (nullif(datos ->> 'inicio', '')) STORED,
  fin          text GENERATED ALWAYS AS (nullif(datos ->> 'fin', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.hitos IS 'Los 25 hitos de cada obra';
CREATE INDEX hitos_proyecto ON obra.hitos (proyecto_id);

CREATE TABLE obra.fotos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  categoria    text GENERATED ALWAYS AS (nullif(datos ->> 'cat', '')) STORED,
  referencia   text GENERATED ALWAYS AS (nullif(datos ->> 'ref', '')) STORED,
  sha256       text GENERATED ALWAYS AS (nullif(datos ->> 'sha256', '')) STORED,
  archivo_id   text GENERATED ALWAYS AS (nullif(datos ->> 'assetId', '')) STORED,
  miniatura_id text GENERATED ALWAYS AS (nullif(datos ->> 'thumbId', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.fotos IS 'Evidencia fotográfica; el archivo está en obra.archivos';
CREATE INDEX fotos_proyecto ON obra.fotos (proyecto_id);

CREATE TABLE obra.documentos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  tipo         text GENERATED ALWAYS AS (nullif(datos ->> 'tipo', '')) STORED,
  referencia   text GENERATED ALWAYS AS (nullif(datos ->> 'ref', '')) STORED,
  sha256       text GENERATED ALWAYS AS (nullif(datos ->> 'sha256', '')) STORED,
  archivo_id   text GENERATED ALWAYS AS (nullif(datos ->> 'assetId', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.documentos IS 'PDF y otros documentos';
CREATE INDEX documentos_proyecto ON obra.documentos (proyecto_id);

CREATE TABLE obra.personal (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  nombre       text GENERATED ALWAYS AS (nullif(datos ->> 'nombre', '')) STORED,
  cargo        text GENERATED ALWAYS AS (nullif(datos ->> 'cargo', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.personal IS 'Fichas del personal y sus capacitaciones';

CREATE TABLE obra.jornadas (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.jornadas IS 'Jornadas de la cuadrilla';
CREATE INDEX jornadas_proyecto ON obra.jornadas (proyecto_id);

CREATE TABLE obra.seguridad (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.seguridad IS 'Checklist previo y autorización de trabajo';
CREATE INDEX seguridad_proyecto ON obra.seguridad (proyecto_id);

CREATE TABLE obra.loto (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.loto IS 'Bloqueo y etiquetado eléctrico';
CREATE INDEX loto_proyecto ON obra.loto (proyecto_id);

CREATE TABLE obra.incidentes (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  severidad    text GENERATED ALWAYS AS (nullif(datos ->> 'severidad', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.incidentes IS 'Incidentes de seguridad';
CREATE INDEX incidentes_proyecto ON obra.incidentes (proyecto_id);

CREATE TABLE obra.danos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.danos IS 'Daños a equipos y bienes';
CREATE INDEX danos_proyecto ON obra.danos (proyecto_id);

CREATE TABLE obra.preventivos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.preventivos IS 'Riesgos y órdenes preventivas';
CREATE INDEX preventivos_proyecto ON obra.preventivos (proyecto_id);

CREATE TABLE obra.cambios (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  codigo       text GENERATED ALWAYS AS (nullif(datos ->> 'codigo', '')) STORED,
  tipo         text GENERATED ALWAYS AS (nullif(datos ->> 'tipo', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.cambios IS 'Imprevistos y órdenes de cambio';
CREATE INDEX cambios_proyecto ON obra.cambios (proyecto_id);

CREATE TABLE obra.pruebas (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  tipo         text GENERATED ALWAYS AS (nullif(datos ->> 'tipo', '')) STORED,
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.pruebas IS 'Pruebas eléctricas y mecánicas';
CREATE INDEX pruebas_proyecto ON obra.pruebas (proyecto_id);

CREATE TABLE obra.actas (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  tipo         text GENERATED ALWAYS AS (nullif(datos ->> 'tipo', '')) STORED,
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.actas IS 'Actas con contenido congelado y firmas';
CREATE INDEX actas_proyecto ON obra.actas (proyecto_id);

CREATE TABLE obra.observaciones (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.observaciones IS 'Observaciones y pendientes';
CREATE INDEX observaciones_proyecto ON obra.observaciones (proyecto_id);

CREATE TABLE obra.herramientas (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  responsable  text GENERATED ALWAYS AS (nullif(datos ->> 'responsable', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.herramientas IS 'Entrega y devolución de herramientas';
CREATE INDEX herramientas_proyecto ON obra.herramientas (proyecto_id);

CREATE TABLE obra.gastos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  codigo       text GENERATED ALWAYS AS (nullif(datos ->> 'codigo', '')) STORED,
  tipo         text GENERATED ALWAYS AS (nullif(datos ->> 'tipo', '')) STORED,
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  fecha        text GENERATED ALWAYS AS (nullif(datos ->> 'fecha', '')) STORED,
  qr_id        text GENERATED ALWAYS AS (nullif(datos ->> 'qrId', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.gastos IS 'Compras menores, uso de materiales, transporte y su pago';
CREATE INDEX gastos_proyecto ON obra.gastos (proyecto_id);

CREATE TABLE obra.qrs (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  titular      text GENERATED ALWAYS AS (nullif(datos ->> 'titular', '')) STORED,
  foto_id      text GENERATED ALWAYS AS (nullif(datos ->> 'fotoId', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.qrs IS 'QR de cobro';
CREATE INDEX qrs_proyecto ON obra.qrs (proyecto_id);

CREATE TABLE obra.estimaciones (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  numero       text GENERATED ALWAYS AS (nullif(datos ->> 'numero', '')) STORED,
  cliente      text GENERATED ALWAYS AS (nullif(datos ->> 'cliente', '')) STORED,
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.estimaciones IS 'Cálculos rápidos y cotizaciones';

CREATE TABLE obra.ia (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  tarea        text GENERATED ALWAYS AS (nullif(datos ->> 'tarea', '')) STORED,
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.ia IS 'Resultados del asistente, por revisar';
CREATE INDEX ia_proyecto ON obra.ia (proyecto_id);

CREATE INDEX proyectos_codigo ON obra.proyectos (codigo);
CREATE INDEX proyectos_cliente_uid ON obra.proyectos (cliente_uid);
CREATE INDEX movimientos_material ON obra.movimientos (material, destino);
CREATE INDEX equipos_serie ON obra.equipos (serie);
CREATE INDEX gastos_estado ON obra.gastos (estado);
CREATE INDEX fotos_archivo ON obra.fotos (archivo_id);
CREATE INDEX fotos_miniatura ON obra.fotos (miniatura_id);
CREATE INDEX documentos_archivo ON obra.documentos (archivo_id);
ALTER TABLE obra.staff ADD CONSTRAINT staff_usuario FOREIGN KEY (id) REFERENCES acceso.usuarios (id) ON DELETE CASCADE;
