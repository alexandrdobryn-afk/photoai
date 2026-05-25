from celery import Celery
from config.settings import get_settings

settings = get_settings()

celery_app = Celery(
    "photoai",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=["ai.workers.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    result_expires=3600,
    task_track_started=True,
    worker_concurrency=settings.MAX_CONCURRENT_JOBS,
    task_time_limit=settings.GENERATION_TIMEOUT_SECONDS,
    task_soft_time_limit=settings.GENERATION_TIMEOUT_SECONDS - 30,
)
