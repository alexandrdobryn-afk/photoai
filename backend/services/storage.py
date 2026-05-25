import boto3
from botocore.config import Config
from config.settings import get_settings

settings = get_settings()


class StorageService:
    def __init__(self):
        self._client = boto3.client(
            "s3",
            endpoint_url=settings.S3_ENDPOINT,
            aws_access_key_id=settings.S3_ACCESS_KEY,
            aws_secret_access_key=settings.S3_SECRET_KEY,
            config=Config(signature_version="s3v4"),
        )
        self._bucket = settings.S3_BUCKET
        self._ensure_bucket()

    def _ensure_bucket(self):
        try:
            self._client.head_bucket(Bucket=self._bucket)
        except Exception:
            self._client.create_bucket(Bucket=self._bucket)
            # Make public-read for local dev (MinIO)
            self._client.put_bucket_policy(
                Bucket=self._bucket,
                Policy=f'{{"Version":"2012-10-17","Statement":[{{"Effect":"Allow","Principal":"*","Action":"s3:GetObject","Resource":"arn:aws:s3:::{self._bucket}/*"}}]}}',
            )

    async def upload_bytes(self, key: str, data: bytes, content_type: str = "image/jpeg"):
        self._client.put_object(
            Bucket=self._bucket,
            Key=key,
            Body=data,
            ContentType=content_type,
        )

    async def upload_file(self, key: str, file_path: str, content_type: str = "image/jpeg"):
        self._client.upload_file(file_path, self._bucket, key, ExtraArgs={"ContentType": content_type})

    async def download_bytes(self, key: str) -> bytes:
        resp = self._client.get_object(Bucket=self._bucket, Key=key)
        return resp["Body"].read()

    async def delete(self, key: str):
        self._client.delete_object(Bucket=self._bucket, Key=key)

    async def delete_many(self, keys: list[str]):
        unique_keys = sorted({key for key in keys if key})
        if not unique_keys:
            return
        self._client.delete_objects(
            Bucket=self._bucket,
            Delete={"Objects": [{"Key": key} for key in unique_keys], "Quiet": True},
        )

    def get_public_url(self, key: str) -> str:
        return f"{settings.S3_PUBLIC_URL}/{key}"
