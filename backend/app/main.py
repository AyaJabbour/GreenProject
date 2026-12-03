from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.routers import (
    acteurs,
    audit,
    auth,
    blocages,
    dashboard,
    decisions,
    projets,
    scenarios,
    taches,
)
from app.seed import seed_demo_data

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    if settings.auto_seed_demo:
        db = SessionLocal()
        try:
            seed_demo_data(db, force_reset=False)
        finally:
            db.close()
    yield


app = FastAPI(
    title="GreenProject API — Coordination des projets bas-carbone",
    description=(
        "API REST FastAPI / PostgreSQL pour la coordination multi-acteurs du programme simulé "
        "« Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma »."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(projets.router)
app.include_router(acteurs.router)
app.include_router(taches.router)
app.include_router(blocages.router)
app.include_router(decisions.router)
app.include_router(audit.router)
app.include_router(scenarios.router)


@app.get("/api/health", tags=["Système"])
def health_check():
    return {
        "status": "ok",
        "service": "GreenProject API",
        "programme": "Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma",
    }
