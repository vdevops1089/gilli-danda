from __future__ import annotations

import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import DateTime, Float, Integer, String, create_engine, desc, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


SERVICE_NAME = "gilli-danda"
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:////tmp/gilli-danda.db")
STATIC_DIR = Path(__file__).parent / "static"

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args=connect_args)


class Base(DeclarativeBase):
    pass


class Score(Base):
    __tablename__ = "gilli_danda_scores"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    player: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    runs: Mapped[int] = mapped_column(Integer, nullable=False)
    distance: Mapped[float] = mapped_column(Float, nullable=False)
    outcome: Mapped[str] = mapped_column(String(16), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class ScoreCreate(BaseModel):
    player: str = Field(min_length=1, max_length=32)
    runs: int = Field(ge=0, le=100)
    distance: float = Field(ge=0, le=500)
    outcome: str = Field(pattern="^(scored|caught)$")

    @field_validator("player")
    @classmethod
    def normalize_player(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise ValueError("player must not be blank")
        return cleaned


class ScoreRead(ScoreCreate):
    id: int
    created_at: datetime


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(
    title="Gilli Danda Arena",
    description="Playable Gilli Danda game and persistent leaderboard API.",
    version="2.0.0",
    lifespan=lifespan,
)


@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "style-src 'self' 'unsafe-inline'; "
        "script-src 'self'; "
        "img-src 'self' data:; "
        "connect-src 'self'"
    )
    return response


@app.get("/health", tags=["operations"])
def health() -> dict[str, str]:
    return {"status": "ok", "service": SERVICE_NAME, "version": "2.0.0"}


@app.get("/ready", tags=["operations"])
def readiness() -> dict[str, str]:
    try:
        with Session(engine) as session:
            session.execute(select(Score.id).limit(1))
        return {"status": "ready", "database": "connected"}
    except Exception as exc:
        raise HTTPException(status_code=503, detail="database unavailable") from exc


@app.get("/api/scores", response_model=list[ScoreRead], tags=["leaderboard"])
def list_scores(limit: int = Query(default=10, ge=1, le=50)) -> list[Score]:
    with Session(engine) as session:
        statement = (
            select(Score)
            .order_by(desc(Score.runs), desc(Score.distance), Score.created_at)
            .limit(limit)
        )
        return list(session.scalars(statement))


@app.post("/api/scores", response_model=ScoreRead, status_code=201, tags=["leaderboard"])
def create_score(payload: ScoreCreate) -> Score:
    score = Score(**payload.model_dump())
    with Session(engine) as session:
        session.add(score)
        session.commit()
        session.refresh(score)
        return score


if STATIC_DIR.exists():
    app.mount("/assets", StaticFiles(directory=STATIC_DIR / "assets"), name="assets")


@app.get("/", include_in_schema=False)
def index():
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)
    return {
        "service": SERVICE_NAME,
        "message": "Frontend is available in the production container build.",
        "docs": "/docs",
    }


@app.get("/{path:path}", include_in_schema=False)
def spa_fallback(path: str):
    candidate = STATIC_DIR / path
    if STATIC_DIR.exists() and candidate.is_file():
        return FileResponse(candidate)
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)
    raise HTTPException(status_code=404, detail="not found")
