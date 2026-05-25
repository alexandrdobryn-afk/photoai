import uuid
from datetime import datetime
from sqlalchemy import String, Integer, Float, DateTime, ForeignKey, JSON, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def new_uuid() -> str:
    return str(uuid.uuid4())


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=new_uuid)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    name: Mapped[str | None] = mapped_column(String)
    hashed_password: Mapped[str | None] = mapped_column(String)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    characters: Mapped[list["Character"]] = relationship(back_populates="user")
    generations: Mapped[list["Generation"]] = relationship(back_populates="user")


class Character(Base):
    __tablename__ = "characters"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String, ForeignKey("users.id"), nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)

    # S3 paths
    photos: Mapped[list] = mapped_column(JSON, default=list)       # list of s3 keys
    thumbnail_key: Mapped[str | None] = mapped_column(String)
    embedding_key: Mapped[str | None] = mapped_column(String)      # cached .npy embedding
    lora_key: Mapped[str | None] = mapped_column(String)           # optional LoRA weights
    profile_metadata: Mapped[dict | None] = mapped_column(JSON, default=dict)

    # Identity profile tracks
    # flux2: uses uploaded photos directly as multi-reference identity anchors.
    flux2_profile_status: Mapped[str] = mapped_column(String, default="ready")
    embedding_status: Mapped[str] = mapped_column(String, default="processing")
    lora_status: Mapped[str] = mapped_column(String, default="not_requested")
    lora_training_job_id: Mapped[str | None] = mapped_column(String)
    lora_error_message: Mapped[str | None] = mapped_column(Text)

    # Status: processing | ready | error
    status: Mapped[str] = mapped_column(String, default="processing")
    photo_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    user: Mapped["User"] = relationship(back_populates="characters")
    generations: Mapped[list["Generation"]] = relationship(back_populates="character")


class Generation(Base):
    __tablename__ = "generations"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String, ForeignKey("users.id"), nullable=False)
    character_id: Mapped[str] = mapped_column(String, ForeignKey("characters.id"), nullable=False)

    # Prompts
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    negative_prompt: Mapped[str] = mapped_column(Text, default="")
    generation_mode: Mapped[str] = mapped_column(String, default="flux2_multi_reference")
    reference_image_key: Mapped[str | None] = mapped_column(String)

    # Generation params
    aspect_ratio: Mapped[str] = mapped_column(String, default="1:1")
    output_width: Mapped[int] = mapped_column(Integer, default=1024)
    output_height: Mapped[int] = mapped_column(Integer, default=1024)
    steps: Mapped[int] = mapped_column(Integer, default=30)
    identity_strength: Mapped[float] = mapped_column(Float, default=0.75)
    seed: Mapped[int | None] = mapped_column(Integer)
    provider_metadata: Mapped[dict | None] = mapped_column(JSON, default=dict)

    # Output
    result_key: Mapped[str | None] = mapped_column(String)         # S3 key
    job_id: Mapped[str | None] = mapped_column(String, index=True) # Celery task ID

    # Status: pending | processing | done | error
    status: Mapped[str] = mapped_column(String, default="pending")
    error_message: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    user: Mapped["User"] = relationship(back_populates="generations")
    character: Mapped["Character"] = relationship(back_populates="generations")
