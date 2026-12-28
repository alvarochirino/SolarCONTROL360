-- App móvil: pedidos de material desde la obra y teléfonos que reciben avisos.

CREATE TABLE obra.pedidos (
  id           text PRIMARY KEY,
  datos        json NOT NULL,
  proyecto_id  text GENERATED ALWAYS AS (nullif(datos ->> 'proyectoId', '')) STORED REFERENCES obra.proyectos (id),
  codigo       text GENERATED ALWAYS AS (nullif(datos ->> 'codigo', '')) STORED,
  estado       text GENERATED ALWAYS AS (nullif(datos ->> 'estado', '')) STORED,
  creado_por   text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  cambiado_por text,
  cambiado_en  timestamptz NOT NULL DEFAULT now(),
  revision     integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE obra.pedidos IS 'Material que pide la obra y lo que se decidió';
CREATE INDEX pedidos_proyecto ON obra.pedidos (proyecto_id);

CREATE TABLE acceso.dispositivos (
  token      text PRIMARY KEY,                       -- identificador que entrega el servicio de avisos de Expo
  usuario_id text NOT NULL REFERENCES acceso.usuarios (id) ON DELETE CASCADE,
  visto_en   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX dispositivos_usuario ON acceso.dispositivos (usuario_id);
