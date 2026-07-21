# Operations

## Local development

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Container

```bash
docker build -t gilli-danda:local .
docker run --rm -p 8080:8080 gilli-danda:local
```
