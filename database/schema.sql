-- Modèle initial PostgreSQL / PostGIS pour ForestMap.
-- À exécuter dans une base PostgreSQL disposant de l'extension PostGIS.

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS species (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  scientific_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS collection_years (
  year SMALLINT PRIMARY KEY CHECK (year BETWEEN 1900 AND 2200),
  label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Une parcelle peut être recensée lors de plusieurs campagnes.
-- Chaque ligne est une observation annuelle : les campagnes antérieures
-- ne sont pas écrasées lors d'une nouvelle importation.
CREATE TABLE IF NOT EXISTS parcel_observations (
  id BIGSERIAL PRIMARY KEY,
  parcel_code TEXT NOT NULL,
  species_id BIGINT NOT NULL REFERENCES species(id),
  collection_year SMALLINT NOT NULL REFERENCES collection_years(year),
  flowering_months SMALLINT[] NOT NULL DEFAULT '{}',
  area_ha NUMERIC(12,3),
  geom geometry(MultiPolygon, 4326) NOT NULL,
  source_file TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (array_position(flowering_months, 0) IS NULL),
  CHECK (array_position(flowering_months, 13) IS NULL)
);

CREATE INDEX IF NOT EXISTS parcel_observations_geom_gix
  ON parcel_observations USING GIST (geom);
CREATE INDEX IF NOT EXISTS parcel_observations_year_idx
  ON parcel_observations (collection_year);
CREATE INDEX IF NOT EXISTS parcel_observations_species_idx
  ON parcel_observations (species_id);
CREATE INDEX IF NOT EXISTS parcel_observations_code_idx
  ON parcel_observations (parcel_code);

CREATE TABLE IF NOT EXISTS app_users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'consultant')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES app_users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
