"""FastAPI handlers for Ági:n synttäriseinä — Vercel Python runtime exposes `app`."""

from __future__ import annotations

import base64
import os
from contextlib import contextmanager
from typing import Annotated, Any, Self

import psycopg2
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, field_validator, model_validator

load_dotenv()

app = FastAPI(title="Ági Birthday API")

MAX_VOICE_B64_LEN = 2_800_000

_ALLOWED_AUDIO_ROOTS = frozenset(
    {
        "audio/webm",
        "audio/ogg",
        "audio/mp4",
        "audio/mpeg",
        "audio/wav",
    }
)


def _db_url() -> str:
    url = os.getenv("POSTGRES_URL") or os.getenv("DATABASE_URL")
    if not url:
        raise HTTPException(status_code=500, detail="POSTGRES_URL ei ole konffattu.")
    return url


@contextmanager
def get_conn():
    conn = psycopg2.connect(_db_url())
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _normalize_audio_mime(mime: str) -> str:
    root = mime.split(";", maxsplit=1)[0].strip().lower()
    if root not in _ALLOWED_AUDIO_ROOTS:
        raise ValueError("Ääniformaatti ei ole tuettu (webm, ogg, mp4, mpeg, wav).")
    return mime.strip()


def _validate_voice_b64(data: str) -> None:
    if len(data) > MAX_VOICE_B64_LEN:
        raise ValueError("Äänite on liian iso — max ~2 MB.")
    try:
        base64.b64decode(data, validate=True)
    except Exception as exc:  # noqa: BLE001
        raise ValueError("Ääni ei ole kelvollista base64:ä.") from exc


class MessageCreate(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=200)]
    message: Annotated[str, Field(max_length=4000)] = ""
    voice_mime: str | None = None
    voice_base64: str | None = None

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("Nimi ei saa olla tyhjä")
        return s

    @field_validator("message")
    @classmethod
    def strip_message(cls, v: str) -> str:
        return v.strip()

    @field_validator("voice_mime", "voice_base64")
    @classmethod
    def strip_optional(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip()
        return s or None

    @model_validator(mode="after")
    def require_text_or_voice(self) -> Self:
        has_text = len(self.message) > 0
        has_voice = bool(self.voice_mime and self.voice_base64)
        if not has_text and not has_voice:
            raise ValueError("Tarvitaan teksti tai äänite.")
        if (self.voice_mime and not self.voice_base64) or (self.voice_base64 and not self.voice_mime):
            raise ValueError("Äänellä pitää olla sekä mime että data.")
        if has_voice:
            assert self.voice_mime is not None and self.voice_base64 is not None
            _normalize_audio_mime(self.voice_mime)
            _validate_voice_b64(self.voice_base64)
        return self


def _row_to_message(r: tuple[Any, ...]) -> dict[str, Any]:
    voice_mime = r[3]
    voice_b64 = r[4]
    return {
        "id": r[0],
        "name": r[1],
        "content": r[2],
        "created_at": r[5].isoformat() if hasattr(r[5], "isoformat") else str(r[5]),
        "voice_mime": voice_mime,
        "voice_base64": voice_b64,
    }


@app.get("/api/messages")
def list_messages() -> dict:
    """Hae kaikki viestit uusimmasta vanhimpaan."""
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, name, content, voice_mime, voice_base64, created_at
                FROM messages
                ORDER BY created_at DESC
                """
            )
            rows = cur.fetchall()

    return {"messages": [_row_to_message(r) for r in rows]}


@app.post("/api/messages")
def create_message(body: MessageCreate) -> dict:
    """Uusi lämpöinen huudahdus seinälle (teksti ja/tai ääni)."""
    vm = body.voice_mime
    vb = body.voice_base64
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO messages (name, content, voice_mime, voice_base64)
                VALUES (%s, %s, %s, %s)
                RETURNING id, name, content, voice_mime, voice_base64, created_at
                """,
                (body.name, body.message, vm, vb),
            )
            r = cur.fetchone()
            if not r:
                raise HTTPException(status_code=500, detail="INSERT epäonnistui")

    return {"message": _row_to_message(r)}
