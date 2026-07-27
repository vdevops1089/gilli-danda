# Operations

## Health

```bash
curl -fsS http://localhost:4500/health
curl -fsS http://localhost:4500/ready
```

## Local container

```bash
docker build -t gilli-danda:local .
docker run --rm -p 4500:8080 gilli-danda:local
```

## Configuration

| Variable | Purpose | Default |
| --- | --- | --- |
| `DATABASE_URL` | SQLAlchemy database connection | `sqlite:////data/gilli-danda.db` in the container |

## Azure PostgreSQL

Use a Kubernetes Secret or external secret provider. Never commit credentials.
The connection must require TLS:

```text
postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
```

The application creates and owns the `gilli_danda_scores` table.
