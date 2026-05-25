"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";

interface Result {
  id: string;
  image_url: string;
  created_at: string;
  character_name?: string;
}

export function ResultCard({
  result,
  onDelete,
  isDeleting,
}: {
  result: Result;
  onDelete?: (result: Result) => void;
  isDeleting?: boolean;
}) {
  return (
    <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-surface-2 group">
      {onDelete && (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onDelete(result);
          }}
          disabled={isDeleting}
          className="absolute right-2 top-2 z-10 w-8 h-8 rounded-full bg-ink-900/80 border border-surface-3 text-ink-300 flex items-center justify-center opacity-0 group-hover:opacity-100 hover:text-red-300 hover:border-red-400/50 disabled:opacity-40 transition-all"
          aria-label="Delete result"
          title="Delete result"
        >
          <Trash2 size={14} />
        </button>
      )}
      <Link href={`/dashboard/results/${result.id}`} className="block h-full w-full cursor-pointer">
        <img
          src={result.image_url}
          alt=""
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </Link>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 p-3 translate-y-2 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-200">
        {result.character_name && (
          <p className="text-xs text-ink-200 font-body">{result.character_name}</p>
        )}
        <p className="text-xs text-ink-400 font-body">
          {new Date(result.created_at).toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
