from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, Field
from typing import Literal

from db.database import get_db
from db.models import Character, Generation, User
from api.v1.auth import get_current_user
from ai.workers.tasks import generate_image_task
from ai.workers.runtime import run_generation_job
from ai.pipelines.types import (
    MODE_FLUX2_MULTI_REFERENCE,
    MODE_FLUX_PULID_LORA,
    SUPPORTED_GENERATION_MODES,
    GenerationMode,
)

router = APIRouter()

AspectRatio = Literal["1:1", "9:16", "16:9", "4:5", "3:4", "4:3"]
Flux2ModelId = Literal["flux-2-pro", "flux-2-pro-preview", "flux-2-max"]
ReferenceFidelity = Literal["balanced", "strict"]
SUPPORTED_OUTPUT_SIZES: dict[str, tuple[int, int]] = {
    "1:1": (1024, 1024),
    "9:16": (832, 1472),
    "16:9": (1472, 832),
    "4:5": (1024, 1280),
    "3:4": (960, 1280),
    "4:3": (1280, 960),
}


class GenerateRequest(BaseModel):
    character_id: str
    generation_mode: GenerationMode = MODE_FLUX2_MULTI_REFERENCE
    reference_image_key: str | None = None
    prompt: str = Field(default="", max_length=1000)
    negative_prompt: str = Field(
        default="deformed face, distorted face, different person, bad anatomy, "
                "extra fingers, missing fingers, mutated hands, blurry face, low detail",
        max_length=500,
    )
    aspect_ratio: AspectRatio = "1:1"
    output_width: int | None = None
    output_height: int | None = None
    flux2_model_id: Flux2ModelId = "flux-2-pro-preview"
    reference_fidelity: ReferenceFidelity = "strict"
    steps: int = Field(default=30, ge=20, le=50)
    identity_strength: float = Field(default=0.75, ge=0.5, le=1.0)
    seed: int | None = None


@router.post("")
async def generate(
    body: GenerateRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Validate character belongs to user and is ready
    result = await db.execute(
        select(Character).where(
            Character.id == body.character_id,
            Character.user_id == current_user.id,
        )
    )
    character = result.scalar_one_or_none()
    if not character:
        raise HTTPException(404, "Character not found")
    if body.generation_mode not in SUPPORTED_GENERATION_MODES:
        raise HTTPException(400, "Unsupported generation mode")
    if body.generation_mode == MODE_FLUX2_MULTI_REFERENCE and not body.reference_image_key:
        raise HTTPException(400, "Reference image is required for Flux2 multi-reference mode")
    if body.generation_mode == MODE_FLUX2_MULTI_REFERENCE and character.flux2_profile_status != "ready":
        raise HTTPException(
            400,
            f"Flux2 reference profile is not ready yet (status: {character.flux2_profile_status})",
        )
    if body.generation_mode == MODE_FLUX_PULID_LORA and not character.embedding_key:
        raise HTTPException(400, "Character embedding is required for Flux PuLID + LoRA mode")
    if body.generation_mode == MODE_FLUX_PULID_LORA and character.lora_status != "ready":
        raise HTTPException(
            400,
            f"Character LoRA is not ready yet (status: {character.lora_status})",
        )
    if body.generation_mode == MODE_FLUX_PULID_LORA and not character.lora_key:
        raise HTTPException(400, "Character LoRA weights are missing")

    default_width, default_height = SUPPORTED_OUTPUT_SIZES[body.aspect_ratio]
    output_width = body.output_width or default_width
    output_height = body.output_height or default_height
    if (output_width, output_height) != (default_width, default_height):
        raise HTTPException(400, "Output resolution must match the selected aspect ratio preset")

    effective_prompt = body.prompt.strip() or (
        "Place the selected character into the uploaded reference scene. Preserve the "
        "reference composition, camera angle, pose, lighting, atmosphere, background, "
        "and full-body proportions unless the user says otherwise."
    )

    # Create generation record
    generation = Generation(
        user_id=current_user.id,
        character_id=body.character_id,
        prompt=effective_prompt,
        negative_prompt=body.negative_prompt,
        generation_mode=body.generation_mode,
        reference_image_key=body.reference_image_key,
        aspect_ratio=body.aspect_ratio,
        output_width=output_width,
        output_height=output_height,
        steps=body.steps,
        identity_strength=body.identity_strength,
        seed=body.seed,
        status="pending",
    )
    db.add(generation)
    await db.commit()
    await db.refresh(generation)

    if body.generation_mode == MODE_FLUX2_MULTI_REFERENCE:
        # Hosted Flux2 API does not need the local GPU/Celery worker. Running it
        # as a FastAPI background task makes local MVP testing much more stable.
        generation.job_id = generation.id
        background_tasks.add_task(
            run_generation_job,
            generation_id=generation.id,
            character_id=body.character_id,
            generation_mode=body.generation_mode,
            reference_image_key=body.reference_image_key,
            prompt=effective_prompt,
            negative_prompt=body.negative_prompt,
            output_width=output_width,
            output_height=output_height,
            flux2_model_id=body.flux2_model_id,
            reference_fidelity=body.reference_fidelity,
            steps=body.steps,
            identity_strength=body.identity_strength,
            seed=body.seed,
        )
    else:
        # Local PuLID + LoRA remains on Celery because it will need GPU/runtime isolation.
        task = generate_image_task.delay(
            generation_id=generation.id,
            character_id=body.character_id,
            generation_mode=body.generation_mode,
            reference_image_key=body.reference_image_key,
            prompt=effective_prompt,
            negative_prompt=body.negative_prompt,
            output_width=output_width,
            output_height=output_height,
            flux2_model_id=None,
            reference_fidelity=body.reference_fidelity,
            steps=body.steps,
            identity_strength=body.identity_strength,
            seed=body.seed,
        )
        generation.job_id = task.id
    await db.commit()

    return {"job_id": generation.job_id, "generation_id": generation.id}
