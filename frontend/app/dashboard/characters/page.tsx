"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Users } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { CharacterCard } from "@/components/gallery/character-card";

export default function CharactersPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["characters"],
    queryFn: () => api.get("/characters").then((r) => r.data),
    retry: false,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/characters/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["characters"] });
      qc.invalidateQueries({ queryKey: ["results"] });
      toast.success("Character deleted");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || "Failed to delete character");
    },
  });

  const handleDelete = (character: any) => {
    const confirmed = window.confirm(
      `Delete "${character.name}"? This will also delete its generated results and stored files.`
    );
    if (confirmed) {
      deleteMutation.mutate(character.id);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-black text-ink-50 mb-1">
            Characters
          </h1>
          <p className="text-sm text-ink-400">
            Identity profiles built from uploaded reference photos.
          </p>
        </div>
        <Link href="/dashboard/character/new" className="btn-primary">
          <Plus size={16} />
          New character
        </Link>
      </div>

      {isError ? (
        <div className="card text-ink-300">
          Backend is not available or you are not signed in yet.
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="aspect-square skeleton rounded-xl" />
          ))}
        </div>
      ) : data?.items?.length ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {data.items.map((character: any) => (
            <CharacterCard
              key={character.id}
              character={character}
              onDelete={handleDelete}
              isDeleting={deleteMutation.isPending}
            />
          ))}
        </div>
      ) : (
        <div className="card flex flex-col items-center justify-center min-h-[320px] text-center">
          <div className="w-12 h-12 rounded-full bg-surface-3 flex items-center justify-center mb-4">
            <Users size={20} className="text-ink-300" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink-50">
            No characters yet
          </h2>
          <p className="text-sm text-ink-400 mt-2 mb-6 max-w-sm">
            Create your first identity profile before generating reference scenes.
          </p>
          <Link href="/dashboard/character/new" className="btn-primary">
            <Plus size={16} />
            Create character
          </Link>
        </div>
      )}
    </div>
  );
}
