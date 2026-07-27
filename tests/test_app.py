import os
from pathlib import Path

TEST_DB = Path("/tmp/gilli-danda-test.db")
TEST_DB.unlink(missing_ok=True)
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"

from fastapi.testclient import TestClient

from app.main import app


def test_health_and_readiness() -> None:
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["service"] == "gilli-danda"

        ready = client.get("/ready")
        assert ready.status_code == 200
        assert ready.json()["database"] == "connected"


def test_create_and_list_score() -> None:
    with TestClient(app) as client:
        created = client.post(
            "/api/scores",
            json={
                "player": "Vikash",
                "runs": 7,
                "distance": 84.5,
                "outcome": "scored",
            },
        )
        assert created.status_code == 201
        assert created.json()["player"] == "Vikash"

        leaderboard = client.get("/api/scores?limit=10")
        assert leaderboard.status_code == 200
        assert any(item["player"] == "Vikash" for item in leaderboard.json())


def test_rejects_invalid_score() -> None:
    with TestClient(app) as client:
        response = client.post(
            "/api/scores",
            json={
                "player": "",
                "runs": -1,
                "distance": 999,
                "outcome": "invalid",
            },
        )
        assert response.status_code == 422
