from fastapi import APIRouter
from api.v1.upload import router as upload_router
from api.v1.characters import router as characters_router
from api.v1.generate import router as generate_router
from api.v1.jobs import router as jobs_router
from api.v1.results import router as results_router
from api.v1.auth import router as auth_router

router = APIRouter()
router.include_router(auth_router,       prefix="/auth",       tags=["auth"])
router.include_router(upload_router,     prefix="/upload",     tags=["upload"])
router.include_router(characters_router, prefix="/characters", tags=["characters"])
router.include_router(generate_router,   prefix="/generate",   tags=["generate"])
router.include_router(jobs_router,       prefix="/jobs",       tags=["jobs"])
router.include_router(results_router,    prefix="/results",    tags=["results"])
