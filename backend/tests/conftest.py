import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# S'assurer que backend/ est dans sys.path
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Utiliser une base SQLite temporaire isolée pour les tests automatisés afin de ne pas écraser les données de démo PostgreSQL
TEST_DB_PATH = BACKEND_DIR / "tests" / "test_greenproject.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH}"
os.environ["AUTO_SEED_DEMO"] = "true"

from app.database import Base, SessionLocal, engine
from app.main import app
from app.seed import seed_demo_data


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_demo_data(db, force_reset=True)
    finally:
        db.close()
    yield
    engine.dispose()
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c
