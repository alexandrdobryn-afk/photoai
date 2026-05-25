from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from db.database import get_db
from db.models import Character, Generation, User
from api.v1.auth import get_current_user
from services.storage import StorageService
from ai.workers.tasks import preprocess_character_task, train_lora_task

router = APIRouter()


class CreateCharacterRequest(BaseModel):
    name: str
    file_ids: list[dict]  # [{"file_id": "...", "s3_key": "..."}]
    train_lora: bool = False


class CharacterResponse(BaseModel):
    id: str
    name: str
    status: str
    photo_count: int
    thumbnail_url: str | None
    flux2_profile_status: str
    embedding_status: str
    lora_status: str
    lora_training_job_id: str | None = None
    lora_error_message: str | None = None

    class Config:
        from_attributes = True


@router.post("", response_model=CharacterResponse)
async def create_character(
    body: CreateCharacterRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(StorageService),
):
    if not body.name.strip():
        raise HTTPException(400, "Name is required")
    if len(body.file_ids) < 3:
        raise HTTPException(400, "Minimum 3 photos required")
    if body.train_lora and len(body.file_ids) < 10:
        raise HTTPException(400, "Minimum 10 photos required when requesting the LoRA track")

    s3_keys = [f["s3_key"] for f in body.file_ids]

    character = Character(
        user_id=current_user.id,
        name=body.name.strip(),
        photos=s3_keys,
        photo_count=len(s3_keys),
        status="processing" if body.train_lora else "ready",
        thumbnail_key=s3_keys[0],
        flux2_profile_status="ready",
        embedding_status="processing" if body.train_lora else "not_requested",
        lora_status="queued" if body.train_lora else "not_requested",
        profile_metadata={
            "requested_tracks": {
                "flux2_multi_reference": True,
                "flux_pulid_embedding": body.train_lora,
                "flux_pulid_lora": body.train_lora,
            },
            "minimum_photos": 10 if body.train_lora else 3,
        },
    )
    db.add(character)
    await db.commit()
    await db.refresh(character)

    # Flux2 API mode uses uploaded photos directly. Only LoRA/PuLID needs the
    # heavier embedding preprocessing task.
    if body.train_lora:
        preprocess_character_task.delay(character.id)
        lora_task = train_lora_task.delay(character.id)
        character.lora_training_job_id = lora_task.id
        await db.commit()
        await db.refresh(character)

    thumbnail_url = storage.get_public_url(character.thumbnail_key) if character.thumbnail_key else None
    return CharacterResponse(
        id=character.id,
        name=character.name,
        status=character.status,
        photo_count=character.photo_count,
        thumbnail_url=thumbnail_url,
        flux2_profile_status=character.flux2_profile_status,
        embedding_status=character.embedding_status,
        lora_status=character.lora_status,
        lora_training_job_id=character.lora_training_job_id,
        lora_error_message=character.lora_error_message,
    )


@router.get("")
async def list_characters(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(StorageService),
):
    result = await db.execute(
        select(Character)
        .where(Character.user_id == current_user.id)
        .order_by(Character.created_at.desc())
    )
    characters = result.scalars().all()

    items = [
        {
            "id": c.id,
            "name": c.name,
            "status": c.status,
            "flux2_profile_status": c.flux2_profile_status,
            "embedding_status": c.embedding_status,
            "lora_status": c.lora_status,
            "lora_training_job_id": c.lora_training_job_id,
            "lora_error_message": c.lora_error_message,
            "photo_count": c.photo_count,
            "thumbnail_url": storage.get_public_url(c.thumbnail_key) if c.thumbnail_key else None,
            "created_at": c.created_at.isoformat(),
        }
        for c in characters
    ]
    return {"items": items, "total": len(items)}


@router.get("/{character_id}")
async def get_character(
    character_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(StorageService),
):
    result = await db.execute(
        select(Character).where(
            Character.id == character_id,
            Character.user_id == current_user.id,
        )
    )
    character = result.scalar_one_or_none()
    if not character:
        raise HTTPException(404, "Character not found")

    photo_urls = [storage.get_public_url(k) for k in (character.photos or [])]

    return {
        "id": character.id,
        "name": character.name,
        "status": character.status,
        "flux2_profile_status": character.flux2_profile_status,
        "embedding_status": character.embedding_status,
        "lora_status": character.lora_status,
        "lora_training_job_id": character.lora_training_job_id,
        "lora_error_message": character.lora_error_message,
        "photo_count": character.photo_count,
        "thumbnail_url": storage.get_public_url(character.thumbnail_key) if character.thumbnail_key else None,
        "photo_urls": photo_urls,
        "has_lora": bool(character.lora_key),
        "created_at": character.created_at.isoformat(),
    }


@router.delete("/{character_id}", status_code=204)
async def delete_character(
    character_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(StorageService),
):
    result = await db.execute(
        select(Character).where(
            Character.id == character_id,
            Character.user_id == current_user.id,
        )
    )
    character = result.scalar_one_or_none()
    if not character:
        raise HTTPException(404, "Character not found")

    generations_result = await db.execute(
        select(Generation).where(
            Generation.character_id == character.id,
            Generation.user_id == current_user.id,
        )
    )
    generations = generations_result.scalars().all()

    keys_to_delete: list[str] = []
    keys_to_delete.extend(character.photos or [])
    keys_to_delete.extend(
        [
            character.thumbnail_key,
            character.embedding_key,
            character.lora_key,
        ]
    )
    for generation in generations:
        keys_to_delete.extend([generation.reference_image_key, generation.result_key])

    await storage.delete_many([key for key in keys_to_delete if key])

    for generation in generations:
        await db.delete(generation)
    await db.delete(character)
    await db.commit()
