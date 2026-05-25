import logging

from sqlalchemy import select

from ai.pipelines.flux2_multi_reference import Flux2MultiReferencePipeline
from ai.pipelines.flux_pulid_lora import FluxPulidLoraPipeline
from ai.pipelines.types import MODE_FLUX2_MULTI_REFERENCE, MODE_FLUX_PULID_LORA
from db.database import AsyncSessionLocal
from db.models import Character, Generation
from services.storage import StorageService

logger = logging.getLogger(__name__)


async def run_generation_job(
    generation_id: str,
    character_id: str,
    generation_mode: str,
    reference_image_key: str | None,
    prompt: str,
    negative_prompt: str,
    output_width: int,
    output_height: int,
    flux2_model_id: str | None,
    reference_fidelity: str,
    steps: int,
    identity_strength: float,
    seed: int | None,
):
    async with AsyncSessionLocal() as db:
        gen_result = await db.execute(select(Generation).where(Generation.id == generation_id))
        generation = gen_result.scalar_one_or_none()
        if not generation:
            return

        char_result = await db.execute(select(Character).where(Character.id == character_id))
        character = char_result.scalar_one_or_none()
        if not character:
            generation.status = "error"
            generation.error_message = "Character not found"
            await db.commit()
            return

        storage = StorageService()

        try:
            generation.status = "processing"
            await db.commit()

            if generation_mode == MODE_FLUX2_MULTI_REFERENCE:
                if not reference_image_key:
                    raise ValueError("Reference image is required for Flux2 multi-reference mode")
                pipeline = Flux2MultiReferencePipeline(storage)
                result_bytes = await pipeline.generate(
                    photo_keys=character.photos,
                    reference_image_key=reference_image_key,
                    prompt=prompt,
                    negative_prompt=negative_prompt,
                    output_width=output_width,
                    output_height=output_height,
                    model_id=flux2_model_id,
                    reference_fidelity=reference_fidelity,
                    steps=steps,
                    identity_strength=identity_strength,
                    seed=seed,
                )
            elif generation_mode == MODE_FLUX_PULID_LORA:
                if not character.embedding_key:
                    raise ValueError("Character embedding not found")
                if not character.lora_key:
                    raise ValueError("Character LoRA weights not found")
                pipeline = FluxPulidLoraPipeline(storage)
                embedding_bytes = await storage.download_bytes(character.embedding_key)
                result_bytes = await pipeline.generate(
                    embedding_bytes=embedding_bytes,
                    photo_keys=character.photos,
                    reference_image_key=reference_image_key,
                    lora_key=character.lora_key,
                    prompt=prompt,
                    negative_prompt=negative_prompt,
                    output_width=output_width,
                    output_height=output_height,
                    steps=steps,
                    identity_strength=identity_strength,
                    seed=seed,
                )
            else:
                raise ValueError(f"Unsupported generation mode: {generation_mode}")

            result_key = f"results/{generation_id}/output.jpg"
            await storage.upload_bytes(result_key, result_bytes, "image/jpeg")

            generation.result_key = result_key
            generation.status = "done"
            await db.commit()
            logger.info("Generation %s completed", generation_id)

        except Exception as exc:
            logger.error("Generation %s failed: %s", generation_id, exc, exc_info=True)
            generation.status = "error"
            generation.error_message = str(exc)[:500]
            await db.commit()
            raise
