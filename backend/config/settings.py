from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # App
    APP_ENV: str = "development"
    SECRET_KEY: str = "change-me-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://photoai:photoai@localhost:5432/photoai"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # S3 / MinIO
    S3_ENDPOINT: str = "http://localhost:9000"
    S3_ACCESS_KEY: str = "minioadmin"
    S3_SECRET_KEY: str = "minioadmin"
    S3_BUCKET: str = "photoai"
    S3_PUBLIC_URL: str = "http://localhost:9000/photoai"

    # AI Models
    AI_PROVIDER: str = "flux"        # "flux" | "sdxl"
    DEFAULT_GENERATION_MODE: str = "flux2_multi_reference"
    FLUX_MODEL_ID: str = "black-forest-labs/FLUX.1-dev"
    FLUX2_MODEL_ID: str = "flux-2-pro"
    BFL_API_BASE_URL: str = "https://api.bfl.ai"
    BFL_API_KEY: str | None = None
    SDXL_MODEL_ID: str = "stabilityai/stable-diffusion-xl-base-1.0"
    DEVICE: str = "cuda"             # "cuda" | "cpu"
    DTYPE: str = "float16"           # "float16" | "bfloat16"

    # PuLID / InstantID
    ENABLE_LORA: bool = True
    ENABLE_LORA_TRAINING: bool = False
    PULID_CKPT: str = "models/pulid/pulid_flux_v0.9.1.safetensors"
    LORA_DIR: str = "models/loras"
    INSTANTID_CKPT: str = "models/instantid/ip-adapter.bin"
    CONTROLNET_DEPTH_ID: str = "depth-anything/Depth-Anything-V2-Small-hf"

    # Workers
    MAX_CONCURRENT_JOBS: int = 2
    GENERATION_TIMEOUT_SECONDS: int = 300


@lru_cache
def get_settings() -> Settings:
    return Settings()
