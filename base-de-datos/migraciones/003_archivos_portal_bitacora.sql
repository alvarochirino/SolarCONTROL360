-- Archivos, identificaciones, portal del cliente, noticias y bitácora.

CREATE TABLE obra.archivos (
  id         text PRIMARY KEY,
  mime       text NOT NULL,
  bytes      integer NOT NULL,
  sha256     text NOT NULL,
  contenido  bytea,                                  -- vacío si ALMACEN_ARCHIVOS=disco
  subido_por text,
  subido_en  timestamptz NOT NULL DEFAULT now()
);
-- Las fotos ya vienen comprimidas: guardarlas sin recomprimir ahorra procesador.
ALTER TABLE obra.archivos ALTER COLUMN contenido SET STORAGE EXTERNAL;

-- CI o NIT de clientes y personal. Sólo lo leen el propietario y quien lo registró.
CREATE TABLE obra.identidades (
  clave         text PRIMARY KEY,
  datos         json NOT NULL,
  registrado_por text NOT NULL,
  registrado_en timestamptz NOT NULL DEFAULT now()
);

-- Resumen publicado para cada cliente. No contiene costos ni datos internos.
CREATE TABLE obra.portal (
  usuario_id   text PRIMARY KEY REFERENCES acceso.usuarios (id) ON DELETE CASCADE,
  datos        json NOT NULL,
  publicado_en timestamptz NOT NULL DEFAULT now()
);

-- Mensajes que el cliente envía desde su portal.
CREATE TABLE obra.entrada (
  id          text PRIMARY KEY REFERENCES acceso.usuarios (id) ON DELETE CASCADE,
  datos       json NOT NULL,
  cambiado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE obra.noticias (
  id          text PRIMARY KEY,
  datos       json NOT NULL,
  cambiado_en timestamptz NOT NULL DEFAULT now()
);

-- Bitácora: la escribe el servidor en la misma transacción que el cambio.
CREATE TABLE obra.bitacora (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fecha       timestamptz NOT NULL DEFAULT now(),
  usuario_id  text,
  rol         text,
  coleccion   text NOT NULL,
  registro_id text NOT NULL,
  proyecto_id text,
  cambios     text[] NOT NULL DEFAULT '{}',
  motivo      text NOT NULL DEFAULT ''
);
CREATE INDEX bitacora_fecha ON obra.bitacora (fecha DESC);
CREATE INDEX bitacora_proyecto ON obra.bitacora (proyecto_id, fecha DESC);

CREATE FUNCTION obra.bitacora_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'La bitácora no se modifica ni se borra';
END $$;
CREATE TRIGGER bitacora_inmutable BEFORE UPDATE OR DELETE OR TRUNCATE ON obra.bitacora
  FOR EACH STATEMENT EXECUTE FUNCTION obra.bitacora_inmutable();
