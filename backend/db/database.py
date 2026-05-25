from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy import text
from config.settings import get_settings
from db.models import Base

settings = get_settings()

engine = create_async_engine(settings.DATABASE_URL, echo=False, pool_pre_ping=True)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("ALTER TABLE characters ADD COLUMN IF NOT EXISTS profile_metadata JSON DEFAULT '{}'"))
        await conn.execute(text("ALTER TABLE characters ADD COLUMN IF NOT EXISTS flux2_profile_status VARCHAR DEFAULT 'ready'"))
        await conn.execute(text("ALTER TABLE characters ADD COLUMN IF NOT EXISTS embedding_status VARCHAR DEFAULT 'processing'"))
        await conn.execute(text("ALTER TABLE characters ADD COLUMN IF NOT EXISTS lora_status VARCHAR DEFAULT 'not_requested'"))
        await conn.execute(text("ALTER TABLE characters ADD COLUMN IF NOT EXISTS lora_training_job_id VARCHAR"))
        await conn.execute(text("ALTER TABLE characters ADD COLUMN IF NOT EXISTS lora_error_message TEXT"))
        await conn.execute(text("ALTER TABLE generations ADD COLUMN IF NOT EXISTS generation_mode VARCHAR DEFAULT 'flux2_multi_reference'"))
        await conn.execute(text("ALTER TABLE generations ADD COLUMN IF NOT EXISTS reference_image_key VARCHAR"))
        await conn.execute(text("ALTER TABLE generations ADD COLUMN IF NOT EXISTS aspect_ratio VARCHAR DEFAULT '1:1'"))
        await conn.execute(text("ALTER TABLE generations ADD COLUMN IF NOT EXISTS output_width INTEGER DEFAULT 1024"))
        await conn.execute(text("ALTER TABLE generations ADD COLUMN IF NOT EXISTS output_height INTEGER DEFAULT 1024"))
        await conn.execute(text("ALTER TABLE generations ADD COLUMN IF NOT EXISTS provider_metadata JSON DEFAULT '{}'"))


async def get_db() -> AsyncSession:  # type: ignore[misc]
    async with AsyncSessionLocal() as session:
        yield session
