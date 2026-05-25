# PhotoAI

Identity-preserving full-scene photo generation.

The product goal is not a simple face swap. A user uploads identity photos,
creates a reusable profile, uploads a scene reference, and receives a new
photorealistic image that preserves identity, body presence, lighting,
composition, and atmosphere as much as the selected pipeline allows.

## Product Flow

1. Upload 3-10 identity photos and create a character profile.
2. Backend validates photos and builds an identity embedding.
3. Open the generator.
4. Choose one of two modes:
   - `Flux2 API`: hosted multi-reference generation for the first production MVP.
   - `Flux PuLID + LoRA`: local GPU pipeline for stronger identity control and experiments.
5. Upload a scene reference photo.
6. Add optional instructions such as style, lighting, or small edits.
7. Generate, poll the job, and save the result to the gallery.

## Stack

- Frontend: Next.js 14, React Query, Tailwind, NextAuth
- API: FastAPI
- Queue: Celery + Redis
- Database: PostgreSQL
- Storage: MinIO/S3-compatible object storage
- AI modes:
  - FLUX.2 multi-reference API provider
  - Local FLUX.1-dev + PuLID + optional LoRA pipeline
  - GFPGAN / Real-ESRGAN postprocess in the local GPU path

## Project Structure

```text
photoai/
  frontend/                 Next.js app
  backend/                  FastAPI, DB models, workers, AI pipelines
  docker/                   Dockerfiles and docker-compose.yml
```

Important files:

```text
frontend/app/dashboard/generate/page.tsx
backend/api/v1/generate.py
backend/ai/workers/tasks.py
backend/ai/pipelines/flux2_multi_reference.py
backend/ai/pipelines/flux_pulid_lora.py
backend/ai/pipelines/generation.py
```

## Local Setup

### 1. Configure env files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Set at minimum:

```env
SECRET_KEY=change-this
BFL_API_KEY=your-bfl-key-for-flux2-mode
NEXTAUTH_SECRET=change-this
```

### 2. Start services

Run compose from the `docker` directory:

```bash
cd docker
docker compose up --build
```

Services:

- Frontend: http://localhost:3000
- API docs: http://localhost:8000/docs
- MinIO console: http://localhost:9001

## Safe Frontend Deploy

Vercel should deploy the `frontend` directory only. Do not add backend secrets
to Vercel while this is a public demo.

For a safe frontend-only build, set these Vercel environment variables:

```env
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_API_URL=
NEXTAUTH_SECRET=generate-a-random-value-in-vercel
```

Do not set these on the frontend deployment:

```env
BFL_API_KEY
GEMINI_API_KEY
DATABASE_URL
REDIS_URL
S3_SECRET_KEY
SECRET_KEY
```

In demo mode, the app uses mock characters/results and does not call the
backend, BFL, Gemini, MinIO, PostgreSQL, or Redis. When a real API is deployed
later, turn demo mode off and set:

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_API_URL=https://your-api-domain.com/api/v1
```

## Generation Modes

### Flux2 API

Best first production path. It uses the character's uploaded identity photos
plus the scene reference image and sends them to the hosted FLUX.2 provider.
This mode requires `BFL_API_KEY`.

Use it for:

- Fast MVP deployment
- Better reliability without managing GPUs
- Multi-reference image editing and reference-scene generation

### Flux PuLID + LoRA

Local GPU path. It loads FLUX locally, uses PuLID-style identity conditioning,
and supports optional per-character LoRA weights via `Character.lora_key`.

Use it for:

- Cost control after the product flow works
- Stronger identity experiments
- Premium or slower high-control jobs

This path still needs hardening against the exact PuLID/FLUX integration API
used in the deployed worker image.

## Current Caveats

- Vercel should host only the frontend. Generation needs a hosted API provider
  or a separate GPU worker.
- FLUX.2 provider response shapes can change, so the provider is isolated in
  `backend/ai/pipelines/flux2_multi_reference.py`.
- Per-user LoRA training is not implemented yet; the schema supports storing
  LoRA weights once a training job is added.
- Existing databases created before the new fields may need migration or a
  clean local reset because this project currently uses `create_all`, not
  Alembic migrations.
