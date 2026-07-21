from fastapi import FastAPI

app = FastAPI(title="gilli-danda", version="1.0.0")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "gilli-danda"}
