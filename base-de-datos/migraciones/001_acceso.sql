-- Acceso: usuarios y sesiones.
CREATE SCHEMA IF NOT EXISTS acceso;
CREATE SCHEMA IF NOT EXISTS obra;

CREATE TABLE acceso.usuarios (
  id            text PRIMARY KEY,
  correo        text NOT NULL,
  nombre        text NOT NULL,
  clave_hash    text NOT NULL,                       -- scrypt; nunca la contraseña
  tipo          text NOT NULL DEFAULT 'EQUIPO' CHECK (tipo IN ('EQUIPO', 'CLIENTE')),
  propietario   boolean NOT NULL DEFAULT false,      -- asigna perfiles y ve identificaciones
  activo        boolean NOT NULL DEFAULT true,
  debe_cambiar  boolean NOT NULL DEFAULT false,      -- contraseña temporal
  demo          boolean NOT NULL DEFAULT false,
  creado_en     timestamptz NOT NULL DEFAULT now(),
  ultimo_acceso timestamptz
);
CREATE UNIQUE INDEX usuarios_correo ON acceso.usuarios (lower(correo));

CREATE TABLE acceso.sesiones (
  huella     text PRIMARY KEY,                       -- sha256 del identificador que guarda el navegador
  usuario_id text NOT NULL REFERENCES acceso.usuarios (id) ON DELETE CASCADE,
  creada_en  timestamptz NOT NULL DEFAULT now(),
  vence_en   timestamptz NOT NULL,
  agente     text
);
CREATE INDEX sesiones_usuario ON acceso.sesiones (usuario_id);
