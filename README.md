# Teacher Gift Card — Birthday Message Wall

A real-time birthday message wall built as a personal gift. Visitors can leave a written message or record a voice note directly in the browser. All messages are persisted in a PostgreSQL database and displayed live.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Components](#components)
- [API](#api)
- [Database](#database)
- [Environment Variables](#environment-variables)
- [Local Development](#local-development)
- [Deployment (Vercel)](#deployment-vercel)

---

## Overview

The app is a single-page React application served as a static bundle by Vite. A Python FastAPI backend runs as a Vercel Serverless Function and handles all reads and writes to a PostgreSQL database (Vercel Postgres). Every message on the wall is fetched live from the database — no mock data.

Features:
- Leave a text message on the wall
- Record a voice note (up to 60 seconds, ~2 MB) directly in the browser
- Live message count stat card
- Animated entrance effects (Framer Motion)
- Glassmorphism UI with a Finnish blue / gold colour palette

---

## Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 18 | UI framework |
| TypeScript | ~5.6 | Static typing |
| Vite | 6 | Build tool & dev server |
| Tailwind CSS | 3 | Utility-first styling |
| Framer Motion | 12 | Animations |
| Playfair Display / Montserrat | — | Display & body fonts (Google Fonts) |

### Backend
| Technology | Purpose |
|---|---|
| Python 3 | Runtime |
| FastAPI | REST API framework |
| Pydantic v2 | Request validation |
| psycopg2-binary | PostgreSQL driver |
| python-dotenv | Environment variable loading |

### Infrastructure
| Service | Purpose |
|---|---|
| Vercel | Hosting (static frontend + Python serverless functions) |
| Vercel Postgres | Managed PostgreSQL database |

---

## Project Structure

```
teacher-gift-card/
│
├── api/
│   ├── __init__.py
│   └── index.py              # FastAPI app — all API endpoints
│
├── scripts/
│   ├── schema.sql            # SQL schema (run once to initialise the DB)
│   └── init_db.py            # Python helper to execute schema.sql
│
├── src/
│   ├── App.tsx               # Root component
│   ├── main.tsx              # React entry point
│   ├── index.css             # Global styles + Tailwind directives
│   ├── vite-env.d.ts         # Vite type declarations
│   │
│   ├── components/
│   │   └── birthday/
│   │       ├── BirthdayPage.tsx    # Page orchestrator
│   │       ├── HeroSection.tsx     # Animated title / tagline
│   │       ├── StatsSection.tsx    # Row of stat cards
│   │       ├── StatCard.tsx        # Individual stat card
│   │       ├── MessageWall.tsx     # Scrollable list of messages
│   │       ├── MessageListItem.tsx # Single message row (text + optional audio)
│   │       ├── MessageForm.tsx     # Post new message form
│   │       ├── VoiceRecorder.tsx   # In-browser audio recorder widget
│   │       ├── PageShell.tsx       # Full-page layout wrapper
│   │       └── SiteFooter.tsx      # Footer
│   │
│   ├── hooks/
│   │   └── useWallMessages.ts  # Data-fetching hook (fetch + refresh)
│   │
│   ├── lib/
│   │   ├── birthdayStats.ts    # Derives stat card data from message count
│   │   ├── blobToBase64.ts     # Converts a Blob to a base64 string
│   │   ├── formatFi.ts         # Finnish locale date/time helpers
│   │   ├── messagesApi.ts      # fetch/post wrappers for /api/messages
│   │   ├── motionVariants.ts   # Shared Framer Motion animation variants
│   │   └── voiceLimits.ts      # Constants: max recording length & size
│   │
│   └── types/
│       └── message.ts          # WallMessage TypeScript type
│
├── public/                     # Static assets served as-is
├── index.html                  # HTML shell
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── postcss.config.mjs
├── vercel.json                 # Vercel build + rewrite rules
├── package.json
└── requirements.txt            # Python dependencies
```

---

## Components

### `BirthdayPage`
Top-level page component. Fetches all wall messages via `useWallMessages`, derives stat data, and composes the full layout.

### `HeroSection`
Animated header with the honoree's name, a subtitle, and a decorative gold divider. Uses Framer Motion spring transitions.

### `StatsSection` / `StatCard`
A 3-column grid of animated stat cards. Stats are derived by `birthdayStats.ts` based on the live message count.

### `MessageWall`
Scrollable panel (max height 560 px) listing all messages newest-first with a manual refresh button. Shows a loading placeholder and an error banner when needed.

### `MessageListItem`
Renders a single message: author name, timestamp (Finnish locale), message text, and an `<audio>` player if a voice recording is attached.

### `MessageForm`
Controlled form for submitting a new message. Validates that at least one of text or voice is provided, then calls `postWallMessage` and triggers a wall refresh on success.

### `VoiceRecorder`
Records audio via the browser `MediaRecorder` API. Picks the best supported codec (webm/opus → webm → ogg/opus → ogg), enforces the 60-second / ~2 MB limit, and returns a `{ mime, base64 }` attachment to the form.

### `PageShell`
Full-page layout wrapper: deep-blue-to-navy gradient background, radial gold/snow highlights, and a centred max-width content column.

---

## API

All routes are served from `api/index.py` under the `/api` path prefix.

### `GET /api/messages`
Returns all messages ordered newest-first.

**Response**
```json
{
  "messages": [
    {
      "id": 1,
      "name": "Alice",
      "content": "Happy birthday!",
      "created_at": "2026-05-06T10:00:00+00:00",
      "voice_mime": null,
      "voice_base64": null
    }
  ]
}
```

### `POST /api/messages`
Creates a new message. At least one of `message` (text) or `voice_mime` + `voice_base64` must be provided.

**Request body**
```json
{
  "name": "Alice",
  "message": "Happy birthday!",
  "voice_mime": "audio/webm;codecs=opus",
  "voice_base64": "<base64-encoded audio>"
}
```

**Validation rules**
- `name`: 1–200 characters, trimmed, required
- `message`: up to 4000 characters
- `voice_base64`: max ~2.8 MB (base64 chars), must decode as valid base64
- `voice_mime`: must be one of `audio/webm`, `audio/ogg`, `audio/mp4`, `audio/mpeg`, `audio/wav`

**Response** — the newly created message object (same shape as list items).

---

## Database

The schema is defined in [scripts/schema.sql](scripts/schema.sql) and applied by [scripts/init_db.py](scripts/init_db.py).

```sql
CREATE TABLE IF NOT EXISTS messages (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(200) NOT NULL,
  content      TEXT         NOT NULL DEFAULT '',
  voice_mime   VARCHAR(160),
  voice_base64 TEXT,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
```

All columns — including the voice fields — are created in this single `CREATE TABLE` statement. There are no separate migration files; running `init_db.py` once is sufficient.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `POSTGRES_URL` | Yes | Full PostgreSQL connection string (`postgres://user:pass@host/db`) |
| `DATABASE_URL` | Fallback | Alternative name for the connection string |

Create a `.env` file in the project root for local development:

```env
POSTGRES_URL=postgres://user:password@localhost:5432/teacher_gift_card
```

---

## Local Development

### Prerequisites

- Node.js ≥ 18
- Python ≥ 3.11
- A running PostgreSQL instance

### 1. Install dependencies

```bash
# Frontend
npm install

# Backend
pip install -r requirements.txt
```

### 2. Configure environment

```bash
# Create .env in the project root and add your connection string
echo "POSTGRES_URL=postgres://user:password@localhost:5432/teacher_gift_card" > .env
```

### 3. Initialise the database

```bash
python scripts/init_db.py
```

This creates the `messages` table and index if they do not already exist.

### 4. Start the development servers

**Frontend** (Vite dev server on http://localhost:5173):
```bash
npm run dev
```

**Backend** (FastAPI on http://localhost:8000):
```bash
uvicorn api.index:app --reload
```

The Vite dev server should proxy `/api/*` requests to the FastAPI server. Add a proxy entry to `vite.config.ts` if not already present:

```ts
server: {
  proxy: {
    "/api": "http://localhost:8000",
  },
},
```

### 5. Build for production

```bash
npm run build   # outputs to dist/
```

---

## Deployment (Vercel)

1. Push the repository to GitHub.
2. Import the project in the [Vercel dashboard](https://vercel.com/new).
3. Add the `POSTGRES_URL` environment variable (from **Vercel Postgres → your database → `.env.local` tab**).
4. Vercel uses the configuration in `vercel.json`:
   - Runs `npm run build` and serves `dist/` as the static frontend.
   - Deploys `api/index.py` as a Python serverless function.
   - Rewrites all `/api/*` requests to that function.
5. After the first deployment, initialise the database once by running `python scripts/init_db.py` locally with the production `POSTGRES_URL` set in your environment.
