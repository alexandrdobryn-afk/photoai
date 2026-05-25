from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from db.database import get_db
from db.models import Generation, Character, User
from api.v1.auth import get_current_user
from services.storage import StorageService

router = APIRouter()


@router.get("")
async def list_results(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    character_id: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(StorageService),
):
    q = (
        select(Generation, Character.name)
        .join(Character, Generation.character_id == Character.id)
        .where(
            Generation.user_id == current_user.id,
            Generation.status == "done",
        )
    )
    if character_id:
        q = q.where(Generation.character_id == character_id)

    total_q = select(func.count()).select_from(q.subquery())
    total = (await db.execute(total_q)).scalar_one()

    rows = (
        await db.execute(q.order_by(Generation.created_at.desc()).limit(limit).offset(offset))
    ).all()

    items = [
        {
            "id": gen.id,
            "image_url": storage.get_public_url(gen.result_key) if gen.result_key else None,
            "prompt": gen.prompt,
            "generation_mode": gen.generation_mode,
            "aspect_ratio": gen.aspect_ratio,
            "output_width": gen.output_width,
            "output_height": gen.output_height,
            "character_name": char_name,
            "created_at": gen.created_at.isoformat(),
        }
        for gen, char_name in rows
    ]

    return {"items": items, "total": total, "limit": limit, "offset": offset}


@router.get("/{result_id}")
async def get_result(
    result_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(StorageService),
):
    result = await db.execute(
        select(Generation).where(
            Generation.id == result_id,
            Generation.user_id == current_user.id,
        )
    )
    generation = result.scalar_one_or_none()
    if not generation:
        raise HTTPException(404, "Result not found")

    return {
        "id": generation.id,
        "image_url": storage.get_public_url(generation.result_key) if generation.result_key else None,
        "prompt": generation.prompt,
        "negative_prompt": generation.negative_prompt,
        "generation_mode": generation.generation_mode,
        "reference_image_url": storage.get_public_url(generation.reference_image_key) if generation.reference_image_key else None,
        "aspect_ratio": generation.aspect_ratio,
        "output_width": generation.output_width,
        "output_height": generation.output_height,
        "steps": generation.steps,
        "identity_strength": generation.identity_strength,
        "seed": generation.seed,
        "status": generation.status,
        "created_at": generation.created_at.isoformat(),
    }


@router.delete("/{result_id}", status_code=204)
async def delete_result(
    result_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(StorageService),
):
    result = await db.execute(
        select(Generation).where(
            Generation.id == result_id,
            Generation.user_id == current_user.id,
        )
    )
    generation = result.scalar_one_or_none()
    if not generation:
        raise HTTPException(404, "Result not found")

    await storage.delete_many(
        [
            key
            for key in [generation.result_key, generation.reference_image_key]
            if key
        ]
    )
    await db.delete(generation)
    await db.commit()
