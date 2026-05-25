"use client";

import Link from "next/link";
import { AlertCircle, CheckCircle, Clock, Trash2 } from "lucide-react";

interface Character {
  id: string;
  name: string;
  thumbnail_url?: string;
  status: "processing" | "ready" | "error";
  flux2_profile_status?: string;
  embedding_status?: string;
  lora_status?: string;
  photo_count: number;
}

function TrackPill({ label, status }: { label: string; status?: string }) {
  const normalized = status ?? "unknown";
  const ready = normalized === "ready";
  const waiting = ["processing", "queued", "training"].includes(normalized);
  const color = ready
    ? "border-green-400/30 text-green-300 bg-green-400/10"
    : waiting
      ? "border-amber-400/30 text-amber-300 bg-amber-400/10"
      : "border-surface-3 text-ink-500 bg-surface-2";

  return (
    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider ${color}`}>
      {label}: {normalized.replace("_", " ")}
    </span>
  );
}

export function CharacterCard({
  character,
  onDelete,
  isDeleting,
}: {
  character: Character;
  onDelete?: (character: Character) => void;
  isDeleting?: boolean;
}) {
  const statusIcon = {
    ready: <CheckCircle size={12} className="text-green-400" />,
    processing: <Clock size={12} className="text-amber-400 animate-pulse" />,
    error: <AlertCircle size={12} className="text-red-400" />,
  }[character.status];

  return (
    <div className="card-hover aspect-square flex flex-col overflow-hidden p-0 group relative">
      {onDelete && (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onDelete(character);
          }}
          disabled={isDeleting}
          className="absolute right-2 top-2 z-10 w-8 h-8 rounded-full bg-ink-900/80 border border-surface-3 text-ink-300 flex items-center justify-center opacity-0 group-hover:opacity-100 hover:text-red-300 hover:border-red-400/50 disabled:opacity-40 transition-all"
          aria-label={`Delete ${character.name}`}
          title="Delete character"
        >
          <Trash2 size={14} />
        </button>
      )}
      <Link href={`/dashboard/characters/${character.id}`} className="flex-1 bg-surface-2 relative overflow-hidden">
          {character.thumbnail_url ? (
            <img
              src={character.thumbnail_url}
              alt={character.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-4xl font-display font-black text-surface-4">
                {character.name[0]?.toUpperCase()}
              </span>
            </div>
          )}
      </Link>

      <div className="p-3 space-y-2">
        <Link href={`/dashboard/characters/${character.id}`} className="flex items-center gap-1.5">
            {statusIcon}
            <span className="text-sm font-medium text-ink-100 font-body truncate">
              {character.name}
            </span>
        </Link>
        <p className="text-xs text-ink-500 font-body">
          {character.photo_count} photo{character.photo_count !== 1 ? "s" : ""}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <TrackPill label="Flux2" status={character.flux2_profile_status} />
          <TrackPill label="LoRA" status={character.lora_status} />
        </div>
      </div>
    </div>
  );
}

interface Result {
  id: string;
  image_url: string;
  created_at: string;
  character_name?: string;
}

export function ResultCard({ result }: { result: Result }) {
  return (
    <Link
      href={`/dashboard/results/${result.id}`}
      className="relative aspect-[3/4] rounded-xl overflow-hidden bg-surface-2 group cursor-pointer"
    >
      <img
        src={result.image_url}
        alt=""
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-2 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-200">
        <p className="text-xs text-ink-200 font-body">
          {result.character_name}
        </p>
        <p className="text-xs text-ink-400 font-body">
          {new Date(result.created_at).toLocaleDateString()}
        </p>
      </div>
    </Link>
  );
}
