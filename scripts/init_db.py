#!/usr/bin/env python3
"""
Luo `messages`-taulu Vercel Postgres / paikalliseen Postgresiin.

Aja paikallisesti (POSTGRES_URL tai DATABASE_URL .env:ssä):
  python scripts/init_db.py

Vercelissä talleta POSTGRES_URL Storage → Projects → sinun projekti → Environment Variables.
"""

from __future__ import annotations

import os
import sys

import psycopg2
from dotenv import load_dotenv

load_dotenv()

DDL = """
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  voice_mime VARCHAR(160),
  voice_base64 TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
"""


def main() -> int:
    url = os.getenv("POSTGRES_URL") or os.getenv("DATABASE_URL")
    if not url:
        print("Aseta POSTGRES_URL tai DATABASE_URL (esim. .env).", file=sys.stderr)
        return 1
    conn = psycopg2.connect(url)
    try:
        with conn.cursor() as cur:
            cur.execute(DDL)
        conn.commit()
    finally:
        conn.close()
    print("OK: messages-taulu ja äänikentät päivitetty.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
