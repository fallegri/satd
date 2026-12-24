-- Instituciones
CREATE TABLE IF NOT EXISTS institutions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  slug         TEXT UNIQUE NOT NULL,
  logo_url     TEXT,
  active       BOOLEAN DEFAULT true,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- Usuarios
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  password_hash   TEXT NOT NULL,
  role            TEXT NOT NULL CHECK (role IN ('super_admin','admin','decano','coordinador')),
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','disabled')),
  institution_id  UUID REFERENCES institutions(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Solicitudes de registro
CREATE TABLE IF NOT EXISTS registration_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  password_hash   TEXT NOT NULL,
  requested_role  TEXT NOT NULL CHECK (requested_role IN ('admin','decano','coordinador')),
  institution_id  UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Semestres cargados
CREATE TABLE IF NOT EXISTS uploaded_semesters (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  uploaded_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  label          TEXT NOT NULL,
  result_json    JSONB NOT NULL,
  created_at     TIMESTAMPTZ DEFAULT now()
);

-- Índice para listar semestres de una institución ordenados por fecha
CREATE INDEX IF NOT EXISTS idx_uploaded_semesters_institution
  ON uploaded_semesters (institution_id, created_at DESC);
