"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Clock3, Loader2, Microscope } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { PhotoUploadZone } from "@/components/upload/photo-upload-zone";

export default function NewCharacterPage() {
  const [name, setName] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [trainLora, setTrainLora] = useState(true);
  const router = useRouter();
  const qc = useQueryClient();

  const minPhotos = trainLora ? 10 : 3;
  const maxPhotos = 20;
  const ready = name.trim().length > 0 && files.length >= minPhotos;

  const selectedTracks = useMemo(
    () => [
      {
        title: "Flux2 multi-reference profile",
        status: "Ready after upload",
        description:
          "Uses your uploaded identity photos directly as anchors for fast reference-scene generation.",
        icon: CheckCircle2,
        active: true,
      },
      {
        title: "Flux PuLID + LoRA profile",
        status: trainLora ? "Queued after upload" : "Off for this character",
        description:
          "Builds the embedding track and requests LoRA training for stronger identity control when the trainer is configured.",
        icon: trainLora ? Clock3 : Microscope,
        active: trainLora,
      },
    ],
    [trainLora]
  );

  const createMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));
      const { data: uploaded } = await api.post("/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const { data: character } = await api.post("/characters", {
        name,
        file_ids: uploaded.file_ids,
        train_lora: trainLora,
      });

      return character;
    },
    onSuccess: (character) => {
      qc.invalidateQueries({ queryKey: ["characters"] });
      toast.success(
        trainLora
          ? "Character created. Flux2 is available now; LoRA track is queued."
          : "Character created. Flux2 is available now."
      );
      router.push(`/dashboard/characters/${character.id}`);
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || "Failed to create character");
    },
  });

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/characters" className="btn-ghost p-2">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="font-display text-3xl font-black text-ink-50">
            New character
          </h1>
          <p className="text-ink-400 text-sm font-body mt-0.5">
            Create one identity profile with two visible generation tracks.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6">
        <div className="card space-y-6">
          <div>
            <label className="label">Character name</label>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Alex profile"
              className="input"
            />
          </div>

          <div>
            <div className="flex items-end justify-between gap-4 mb-2">
              <div>
                <label className="label mb-1">Reference photos</label>
                <p className="text-xs text-ink-500 font-body">
                  {trainLora
                    ? "Upload 10-20 photos for Flux2 plus the LoRA training request."
                    : "Upload 3-20 photos for the Flux2 multi-reference profile."}
                </p>
              </div>
              <span className="text-xs font-mono text-accent">
                minimum {minPhotos}
              </span>
            </div>
            <PhotoUploadZone
              onFilesChange={setFiles}
              maxFiles={maxPhotos}
              minFiles={minPhotos}
            />
          </div>

          <button
            onClick={() => createMutation.mutate()}
            disabled={!ready || createMutation.isPending}
            className="btn-primary w-full justify-center py-3.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {createMutation.isPending ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Creating profile...
              </>
            ) : (
              "Create character"
            )}
          </button>
        </div>

        <aside className="space-y-4">
          <div className="card space-y-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-accent mb-2">
                Character tracks
              </p>
              <h2 className="font-display text-xl font-bold text-ink-50">
                What gets created
              </h2>
            </div>

            <div className="space-y-3">
              {selectedTracks.map((track) => {
                const Icon = track.icon;
                return (
                  <div
                    key={track.title}
                    className={[
                      "rounded-lg border p-3",
                      track.active
                        ? "border-accent/40 bg-accent/5"
                        : "border-surface-3 bg-surface-2 opacity-70",
                    ].join(" ")}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon size={15} className={track.active ? "text-accent" : "text-ink-500"} />
                      <span className="text-sm font-semibold text-ink-100 font-body">
                        {track.title}
                      </span>
                    </div>
                    <p className="text-xs text-ink-500 font-body mb-2">
                      {track.description}
                    </p>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink-400">
                      {track.status}
                    </span>
                  </div>
                );
              })}
            </div>

            <label className="flex items-start gap-3 rounded-lg border border-surface-3 bg-surface-2 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={trainLora}
                onChange={(event) => setTrainLora(event.target.checked)}
                className="mt-1 accent-accent"
              />
              <span>
                <span className="block text-sm font-semibold text-ink-100 font-body">
                  Request LoRA track
                </span>
                <span className="block text-xs text-ink-500 font-body mt-1">
                  Keep this on when the character should later generate through Flux PuLID + LoRA.
                </span>
              </span>
            </label>
          </div>
        </aside>
      </div>
    </div>
  );
}
