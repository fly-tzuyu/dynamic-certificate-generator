from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import engine
from app.events import router as events_router
from app.models import reflect_models
from app.pdf.routes import router as pdf_router
from app.routes import certificate_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not getattr(app.state, "mapped", False):
        _, certificate = reflect_models(engine)
        app.include_router(certificate_router(certificate))
        app.include_router(pdf_router)
        app.include_router(events_router)
        app.state.mapped = True
    try:
        yield
    finally:
        engine.dispose()


app = FastAPI(title="Certificate API", lifespan=lifespan)

cors_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "").split(",") if origin.strip()]
if cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type"],
    )
