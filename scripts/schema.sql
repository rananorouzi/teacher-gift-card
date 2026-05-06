-- Aja tämä Vercel Postgres / SQL-editorissa tai: psql $POSTGRES_URL -f scripts/schema.sql

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  voice_mime VARCHAR(160),
  voice_base64 TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
