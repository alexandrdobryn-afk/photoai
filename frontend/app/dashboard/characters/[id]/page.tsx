"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { api } from "@/lib/api";

function StatusRow({ label, value }: { label: string; value?: string }) {
  const normalized = value ?? "unknown";
  const ready = normalized === "ready";
  return (
    <div className="flex items-center justify-between rounded-lg border border-surface-3 bg-surface-2 px-4 py-3">
      <span className="text-sm text-ink-300 font-body">{label}</span>
      <span
        className={[
          "rounded-full border px-2 py-1 text-[11px] font-mono uppercase tracking-wider",
          ready
            ? "border-green-400/30 bg-green-400/10 text-green-300"
            : "border-surface-4 bg-ink-900/30 text-ink-400",
        ].join(" ")}
      >
        {normalized.replace("_", " ")}
      </span>
    </div>
  );
}

export default function CharacterDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["character", params.id],
    queryFn: () => api.get(`/characters/${params.id}`).then((response) => response.data),
    retry: false,
  });

  return (
    <div className="space-y-8">
      <Link href="/dashboard/characters" className="btn-ghost inline-flex">
        <ArrowLeft size={16} />
        Characters
      </Link>

      {isLoading ? (
        <div className="card flex items-center gap-3 text-ink-300">
          <Loader2 size={18} className="animate-spin" />
          Loading character...
        </div>
      ) : isError ? (
        <div className="card text-ink-300">
          Could not load this character from the backend.
        </div>
      ) : (
        <div className="grid lg:grid-cols-[360px_1fr] gap-6">
          <div className="card space-y-4">
            <div className="aspect-square rounded-xl overflow-hidden bg-surface-2">
              {data.thumbnail_url ? (
                <img
                  src={data.thumbnail_url}
                  alt={data.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-5xl font-display font-black text-surface-4">
                  {data.name?.[0]?.toUpperCase()}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-accent mb-2">
                Character profile
              </p>
              <h1 className="font-display text-3xl font-black text-ink-50">
                {data.name}
              </h1>
              <p className="text-sm text-ink-400 mt-1">
                {data.photo_count} uploaded reference photos
              </p>
            </div>
            <Link href="/dashboard/generate" className="btn-primary w-full justify-center">
              <Sparkles size={16} />
              Generate with this profile
            </Link>
          </div>

          <div className="card space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink-50">
                Generation readiness
              </h2>
              <p className="text-sm text-ink-400 mt-1">
                These are separate tracks. Flux2 can be ready while LoRA is still queued, training, or not configured.
              </p>
            </div>
            <div className="space-y-3">
              <StatusRow label="Flux2 multi-reference profile" value={data.flux2_profile_status} />
              <StatusRow label="PuLID identity embedding" value={data.embedding_status} />
              <StatusRow label="Flux PuLID + LoRA profile" value={data.lora_status} />
            </div>
            {data.lora_error_message && (
              <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-4">
                <p className="text-xs font-mono uppercase tracking-wider text-amber-300 mb-2">
                  LoRA note
                </p>
                <p className="text-sm text-ink-300 font-body">
                  {data.lora_error_message}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
