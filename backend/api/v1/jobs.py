from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from db.database import get_db
from db.models import Generation, User
from api.v1.auth import get_current_user
from services.storage import StorageService

router = APIRouter()


@router.get("/{job_id}/status")
async def get_job_status(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(StorageService),
):
    result = await db.execute(
        select(Generation).where(
            Generation.job_id == job_id,
            Generation.user_id == current_user.id,
        )
    )
    generation = result.scalar_one_or_none()
    if not generation:
        raise HTTPException(404, "Job not found")

    response: dict = {
        "job_id": job_id,
        "generation_id": generation.id,
        "status": generation.status,
    }

    if generation.status == "done" and generation.result_key:
        response["result"] = {
            "id": generation.id,
            "image_url": storage.get_public_url(generation.result_key),
            "prompt": generation.prompt,
            "generation_mode": generation.generation_mode,
            "aspect_ratio": generation.aspect_ratio,
            "output_width": generation.output_width,
            "output_height": generation.output_height,
        }

    if generation.status == "error":
        response["error"] = generation.error_message

    return response
