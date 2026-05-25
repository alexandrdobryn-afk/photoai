"""
Celery tasks.

These run in a separate worker process with GPU access.
The worker is started with:
  celery -A ai.workers.celery_app worker --loglevel=info
"""

import logging
from ai.workers.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, name="preprocess_character")
def preprocess_character_task(self, character_id: str):
    """
    Download photos from S3, run face detection + alignment,
    build identity embedding, cache result back to S3.
    """
    import asyncio
    from db.database import AsyncSessionLocal
    from db.models import Character
    from sqlalchemy import select
    from ai.pipelines.preprocess import PreprocessPipeline
    from services.storage import StorageService

    async def _run():
        async with AsyncSessionLocal() as db:
            result = await db.execute(select(Character).where(Character.id == character_id))
            character = result.scalar_one_or_none()
            if not character:
                logger.error(f"Character {character_id} not found")
                return

            storage = StorageService()
            pipeline = PreprocessPipeline(storage)

            try:
                self.update_state(state="PROGRESS", meta={"step": "downloading"})
                photo_bytes_list = [
                    await storage.download_bytes(key) for key in character.photos
                ]

                self.update_state(state="PROGRESS", meta={"step": "face_detection"})
                embedding_bytes = await pipeline.process(photo_bytes_list)

                self.update_state(state="PROGRESS", meta={"step": "saving_embedding"})
                embedding_key = f"embeddings/{character_id}/identity.npy"
                await storage.upload_bytes(embedding_key, embedding_bytes, "application/octet-stream")

                character.embedding_key = embedding_key
                character.embedding_status = "ready"
                character.status = "ready"
                await db.commit()
                logger.info(f"Character {character_id} processed successfully")

            except Exception as e:
                logger.error(f"Preprocessing failed for {character_id}: {e}", exc_info=True)
                character.status = "error"
                character.embedding_status = "error"
                await db.commit()
                raise

    asyncio.get_event_loop().run_until_complete(_run())


@celery_app.task(bind=True, name="train_lora")
def train_lora_task(self, character_id: str):
    """
    Prepare the per-character LoRA track.

    Real LoRA training requires a configured GPU trainer. Until that worker is
    wired in, the task records the missing capability explicitly instead of
    pretending a usable LoRA exists.
    """
    import asyncio
    from db.database import AsyncSessionLocal
    from db.models import Character
    from sqlalchemy import select
    from config.settings import get_settings

    settings = get_settings()

    async def _run():
        async with AsyncSessionLocal() as db:
            result = await db.execute(select(Character).where(Character.id == character_id))
            character = result.scalar_one_or_none()
            if not character:
                logger.error(f"Character {character_id} not found")
                return

            try:
                character.lora_status = "training"
                character.lora_error_message = None
                await db.commit()

                if not settings.ENABLE_LORA_TRAINING:
                    character.lora_status = "not_configured"
                    character.lora_error_message = (
                        "LoRA training is requested, but no GPU trainer is configured yet."
                    )
                    await db.commit()
                    return

                # Placeholder for the future GPU trainer integration:
                # 1. download character.photos
                # 2. build LoRA training dataset
                # 3. train FLUX LoRA
                # 4. upload safetensors to storage
                # 5. set character.lora_key and lora_status='ready'
                raise NotImplementedError("LoRA trainer integration is not implemented")

            except Exception as e:
                logger.error(f"LoRA training failed for {character_id}: {e}", exc_info=True)
                character.lora_status = "error"
                character.lora_error_message = str(e)[:500]
                await db.commit()
                raise

    asyncio.get_event_loop().run_until_complete(_run())


@celery_app.task(bind=True, name="generate_image")
def generate_image_task(
    self,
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
    """
    Core generation task:
    1. Load identity embedding from cache
    2. Run FLUX + PuLID pipeline
    3. Postprocess (face restore + upscale)
    4. Upload result to S3
    """
    import asyncio
    from ai.workers.runtime import run_generation_job

    self.update_state(state="PROGRESS", meta={"step": "generating", "mode": generation_mode})
    asyncio.get_event_loop().run_until_complete(
        run_generation_job(
            generation_id=generation_id,
            character_id=character_id,
            generation_mode=generation_mode,
            reference_image_key=reference_image_key,
            prompt=prompt,
            negative_prompt=negative_prompt,
            output_width=output_width,
            output_height=output_height,
            flux2_model_id=flux2_model_id,
            reference_fidelity=reference_fidelity,
            steps=steps,
            identity_strength=identity_strength,
            seed=seed,
        )
    )
