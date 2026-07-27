# Gilli Danda Arena

A playable browser version of the traditional Indian game, built as a secure
FastAPI + React showcase workload for the DevSecOps IDP client demo.

## Features

- Aim, power and timing-based gameplay
- Distance and runs calculation
- Caught-out logic
- Persistent leaderboard through FastAPI
- PostgreSQL support through `DATABASE_URL`
- SQLite fallback for local development
- Multi-stage, non-root container
- Health, readiness and OpenAPI endpoints

## Run locally

```bash
docker build -t gilli-danda:local .
docker run --rm -p 4500:8080 gilli-danda:local
```

Open:

- Game: http://localhost:4500
- Health: http://localhost:4500/health
- API documentation: http://localhost:4500/docs

## Development

Backend:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8080
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

## Database

When `DATABASE_URL` is not supplied, the service uses
`sqlite:////tmp/gilli-danda.db`.

For Azure PostgreSQL:

```text
postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
```

The application creates only its own `gilli_danda_scores` table.
