import uuid
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from fastapi.responses import JSONResponse

from services.storage import StorageService
from api.v1.auth import get_current_user
from db.models import User

router = APIRouter()

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILES = 20
MAX_SIZE_MB = 20


@router.post("")
async def upload_files(
    files: list[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
    storage: StorageService = Depends(StorageService),
):
    if len(files) > MAX_FILES:
        raise HTTPException(400, f"Maximum {MAX_FILES} files per upload")

    file_ids = []
    for file in files:
        if file.content_type not in ALLOWED_TYPES:
            raise HTTPException(400, f"Unsupported file type: {file.content_type}")

        content = await file.read()
        if len(content) > MAX_SIZE_MB * 1024 * 1024:
            raise HTTPException(400, f"File too large: {file.filename}")

        file_id = str(uuid.uuid4())
        key = f"uploads/{current_user.id}/{file_id}{Path(file.filename or 'photo.jpg').suffix}"

        await storage.upload_bytes(key, content, file.content_type or "image/jpeg")
        file_ids.append({"file_id": file_id, "s3_key": key})

    return JSONResponse({"file_ids": file_ids})
