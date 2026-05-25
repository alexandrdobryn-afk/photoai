import base64
import io
import logging
from typing import Any

import httpx
from PIL import Image, ImageOps

from config.settings import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)


class Flux2MultiReferencePipeline:
    """
    Hosted FLUX.2 path.

    This mode sends the user's identity photos plus the scene reference to BFL.
    The exact API shape is isolated here so the product contract does not change
    if BFL tweaks model endpoints or we move this mode to another provider.
    """

    def __init__(self, storage):
        self.storage = storage

    def _image_to_base64(self, data: bytes) -> str:
        image = Image.open(io.BytesIO(data)).convert("RGB")
        buf = io.BytesIO()
        image.save(buf, format="JPEG", quality=92, optimize=True)
        return base64.b64encode(buf.getvalue()).decode("ascii")

    def _identity_crop_to_base64(self, data: bytes) -> str:
        image = Image.open(io.BytesIO(data)).convert("RGB")
        width, height = image.size

        # BFL treats every uploaded image as a visual reference. If we send full
        # character photos, their room, clothes, and pose leak into the output.
        # Send a neutral upper-body crop instead so the reference mostly carries
        # face, hair, skin tone, and identity.
        crop_width = int(width * 0.72)
        crop_height = int(height * 0.72)
        left = max(0, (width - crop_width) // 2)
        top = max(0, int(height * 0.06))
        right = min(width, left + crop_width)
        bottom = min(height, top + crop_height)
        crop = image.crop((left, top, right, bottom))
        crop = ImageOps.fit(crop, (768, 768), method=Image.Resampling.LANCZOS)

        canvas = Image.new("RGB", (896, 896), (242, 242, 242))
        canvas.paste(crop, ((896 - 768) // 2, (896 - 768) // 2))

        buf = io.BytesIO()
        canvas.save(buf, format="JPEG", quality=92, optimize=True)
        return base64.b64encode(buf.getvalue()).decode("ascii")

    async def _poll_result(self, client: httpx.AsyncClient, polling_url: str, headers: dict[str, str]) -> bytes:
        for _ in range(90):
            response = await client.get(polling_url, headers=headers)
            response.raise_for_status()
            payload = response.json()
            status = payload.get("status")
            if status in {"Ready", "ready", "succeeded", "completed"}:
                image_url = (
                    payload.get("result", {}).get("sample")
                    or payload.get("result", {}).get("image")
                    or payload.get("image_url")
                )
                if not image_url:
                    raise RuntimeError("FLUX.2 finished without an image URL")
                image_response = await client.get(image_url)
                image_response.raise_for_status()
                return image_response.content
            if status in {
                "Error",
                "error",
                "Failed",
                "failed",
                "Request Moderated",
                "Content Moderated",
                "Task not found",
            }:
                raise RuntimeError(str(payload.get("error") or payload))

            import asyncio

            await asyncio.sleep(2)

        raise TimeoutError("FLUX.2 generation timed out")

    async def generate(
        self,
        photo_keys: list[str],
        reference_image_key: str,
        prompt: str,
        negative_prompt: str,
        output_width: int,
        output_height: int,
        model_id: str | None,
        reference_fidelity: str,
        steps: int,
        identity_strength: float,
        seed: int | None,
    ) -> bytes:
        if not settings.BFL_API_KEY:
            raise RuntimeError("BFL_API_KEY is required for flux2_multi_reference mode")

        identity_bytes = [await self.storage.download_bytes(k) for k in photo_keys[:4]]
        reference_bytes = await self.storage.download_bytes(reference_image_key)

        scene_reference = self._image_to_base64(reference_bytes)
        identity_references = [self._identity_crop_to_base64(data) for data in identity_bytes]

        prompt_policy = (
            "Image 1 is the source photo and must be treated as the exact target scene. "
            "Keep the same camera angle, framing, perspective, body pose, hand placement, "
            "bicycle position, background architecture, lighting, color palette, garment "
            "shape, neckline, sleeve length, waist seam, skirt length, skirt slit, fabric "
            "folds, body silhouette, bust/waist/hip proportions, and overall realism. "
            "Only transfer the identity from images 2 and onward: face identity, eye color, "
            "hair color, hair length, skin tone, and natural facial structure. Do not invent "
            "a new outfit, do not simplify clothing, do not remove the slit, do not change "
            "the body silhouette, and do not beautify into a generic model. Ignore the "
            "backgrounds, clothing, poses, hand positions, and room details in images 2 "
            "and onward; they are identity references only."
        )
        if reference_fidelity == "balanced":
            prompt_policy = (
                "Use image 1 as the target scene reference. Preserve composition, camera "
                "angle, pose, lighting, background, outfit, and body silhouette as much as "
                "possible while transferring only the identity from images 2 and onward. "
                "Do not use the clothing, pose, or background from identity references."
            )

        payload: dict[str, Any] = {
            "prompt": f"{prompt_policy} User request: {prompt}",
            "input_image": scene_reference,
            "width": output_width,
            "height": output_height,
            "output_format": "jpeg",
        }
        for index, image in enumerate(identity_references, start=2):
            payload[f"input_image_{index}"] = image
        if seed is not None:
            payload["seed"] = seed

        headers = {
            "accept": "application/json",
            "x-key": settings.BFL_API_KEY,
            "Content-Type": "application/json",
        }
        endpoint_model = model_id or settings.FLUX2_MODEL_ID
        endpoint = f"{settings.BFL_API_BASE_URL.rstrip('/')}/v1/{endpoint_model}"

        async with httpx.AsyncClient(timeout=settings.GENERATION_TIMEOUT_SECONDS) as client:
            response = await client.post(endpoint, json=payload, headers=headers)
            try:
                response.raise_for_status()
            except httpx.HTTPStatusError as exc:
                raise RuntimeError(f"FLUX.2 API error {response.status_code}: {response.text}") from exc
            data = response.json()

            if "image" in data:
                image_response = await client.get(data["image"])
                image_response.raise_for_status()
                return image_response.content

            polling_url = data.get("polling_url") or data.get("pollingUrl")
            if not polling_url:
                request_id = data.get("id") or data.get("request_id")
                if not request_id:
                    raise RuntimeError(f"Unexpected FLUX.2 response: {data}")
                polling_url = f"{settings.BFL_API_BASE_URL.rstrip('/')}/v1/get_result?id={request_id}"

            logger.info("FLUX.2 job accepted; polling result")
            return await self._poll_result(client, polling_url, headers)
