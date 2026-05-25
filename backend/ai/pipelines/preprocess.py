"""
Preprocess pipeline:
1. Decode each photo
2. Detect & align faces (InsightFace)
3. Filter low-quality images
4. Build identity embedding (numpy array)
5. Return as bytes for S3 storage
"""

import io
import logging
import numpy as np
import cv2
from PIL import Image

logger = logging.getLogger(__name__)


class PreprocessPipeline:
    def __init__(self, storage):
        self.storage = storage
        self._face_app = None

    def _get_face_app(self):
        if self._face_app is None:
            from insightface.app import FaceAnalysis
            try:
                import onnxruntime as ort
                available = ort.get_available_providers()
            except Exception:
                available = []
            has_cuda = "CUDAExecutionProvider" in available
            providers = (
                ["CUDAExecutionProvider", "CPUExecutionProvider"]
                if has_cuda
                else ["CPUExecutionProvider"]
            )
            self._face_app = FaceAnalysis(
                name="buffalo_l",
                providers=providers,
            )
            self._face_app.prepare(ctx_id=0 if has_cuda else -1, det_size=(640, 640))
        return self._face_app

    def _decode_image(self, data: bytes) -> np.ndarray:
        arr = np.frombuffer(data, np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Failed to decode image")
        return cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    def _detect_faces(self, img: np.ndarray) -> list:
        app = self._get_face_app()
        faces = app.get(img)
        return faces

    def _align_face(self, img: np.ndarray, face) -> np.ndarray:
        """Crop and align face to 512x512."""
        bbox = face.bbox.astype(int)
        x1, y1, x2, y2 = bbox
        # Add padding
        pad = int((x2 - x1) * 0.3)
        x1 = max(0, x1 - pad)
        y1 = max(0, y1 - pad)
        x2 = min(img.shape[1], x2 + pad)
        y2 = min(img.shape[0], y2 + pad)
        cropped = img[y1:y2, x1:x2]
        resized = cv2.resize(cropped, (512, 512), interpolation=cv2.INTER_LANCZOS4)
        return resized

    def _compute_embedding(self, faces: list) -> np.ndarray:
        """Average face embedding across all detected faces."""
        embeddings = [face.normed_embedding for face in faces if face.normed_embedding is not None]
        if not embeddings:
            raise ValueError("No valid embeddings found")
        avg = np.mean(embeddings, axis=0)
        avg = avg / np.linalg.norm(avg)
        return avg

    async def process(self, photo_bytes_list: list[bytes]) -> bytes:
        """
        Process all photos, return identity embedding as .npy bytes.
        """
        all_faces = []
        valid_count = 0

        for i, photo_bytes in enumerate(photo_bytes_list):
            try:
                img = self._decode_image(photo_bytes)
                faces = self._detect_faces(img)

                if not faces:
                    logger.warning(f"No face detected in photo {i+1}, skipping")
                    continue

                # Take best face (highest detection score)
                best_face = max(faces, key=lambda f: f.det_score)

                if best_face.det_score < 0.5:
                    logger.warning(f"Low confidence face in photo {i+1} ({best_face.det_score:.2f}), skipping")
                    continue

                all_faces.append(best_face)
                valid_count += 1
                logger.info(f"Photo {i+1}: face detected, score={best_face.det_score:.3f}")

            except Exception as e:
                logger.error(f"Error processing photo {i+1}: {e}")
                continue

        if valid_count < 1:
            raise ValueError("No valid faces found in any photo. Please upload clearer photos.")

        logger.info(f"Building embedding from {valid_count} valid photos")
        embedding = self._compute_embedding(all_faces)

        # Serialize as .npy bytes
        buf = io.BytesIO()
        np.save(buf, embedding)
        return buf.getvalue()
