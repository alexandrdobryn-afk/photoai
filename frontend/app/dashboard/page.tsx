"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Plus, Sparkles, ImageIcon, Users } from "lucide-react";
import { api } from "@/lib/api";
import { CharacterCard } from "@/components/gallery/character-card";
import { ResultCard } from "@/components/gallery/result-card";

export default function DashboardPage() {
  const { data: characters, isLoading: charsLoading } = useQuery({
    queryKey: ["characters"],
    queryFn: () => api.get("/characters").then((r) => r.data),
    retry: false,
  });

  const { data: results, isLoading: resultsLoading } = useQuery({
    queryKey: ["results", { limit: 6 }],
    queryFn: () => api.get("/results?limit=6").then((r) => r.data),
    retry: false,
  });

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-black text-ink-50 mb-1">
            Dashboard
          </h1>
          <p className="text-ink-400 text-sm font-body">
            Manage your characters and generations
          </p>
        </div>
        <Link href="/dashboard/generate" className="btn-primary">
          <Sparkles size={16} />
          Generate
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Characters", value: characters?.total ?? "—", icon: Users },
          { label: "Generations", value: results?.total ?? "—", icon: ImageIcon },
          { label: "Credits left", value: "∞", icon: Sparkles },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="card flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-surface-3 flex items-center justify-center">
              <Icon size={18} className="text-ink-300" />
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-ink-50">
                {value}
              </p>
              <p className="text-xs text-ink-400 font-body">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Characters */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-ink-50">
            Characters
          </h2>
          <Link
            href="/dashboard/characters"
            className="btn-ghost text-sm flex items-center gap-1"
          >
            View all <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* New character CTA */}
          <Link
            href="/dashboard/character/new"
            className="card-hover border-dashed flex flex-col items-center justify-center gap-3 aspect-square text-center group"
          >
            <div className="w-12 h-12 rounded-full border-2 border-dashed border-surface-4 flex items-center justify-center group-hover:border-accent/40 transition-colors">
              <Plus size={20} className="text-ink-400 group-hover:text-accent transition-colors" />
            </div>
            <span className="text-sm text-ink-400 group-hover:text-ink-200 transition-colors font-body">
              New character
            </span>
          </Link>

          {charsLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="aspect-square skeleton rounded-xl" />
              ))
            : characters?.items?.slice(0, 3).map((char: any) => (
                <CharacterCard key={char.id} character={char} />
              ))}
        </div>
      </section>

      {/* Recent results */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-ink-50">
            Recent generations
          </h2>
          <Link
            href="/dashboard/results"
            className="btn-ghost text-sm flex items-center gap-1"
          >
            View all <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {resultsLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] skeleton rounded-xl" />
              ))
            : results?.items?.map((result: any) => (
                <ResultCard key={result.id} result={result} />
              ))}
        </div>
      </section>
    </div>
  );
}
