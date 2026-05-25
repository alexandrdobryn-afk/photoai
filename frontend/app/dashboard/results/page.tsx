"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImageIcon } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { ResultCard } from "@/components/gallery/result-card";

export default function ResultsPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["results", { limit: 50 }],
    queryFn: () => api.get("/results?limit=50").then((r) => r.data),
    retry: false,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/results/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["results"] });
      toast.success("Result deleted");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || "Failed to delete result");
    },
  });

  const handleDelete = (result: any) => {
    const confirmed = window.confirm("Delete this result and its stored image?");
    if (confirmed) {
      deleteMutation.mutate(result.id);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-black text-ink-50 mb-1">
          Results
        </h1>
        <p className="text-sm text-ink-400">
          Generated images from Flux2 API and Flux PuLID + LoRA modes.
        </p>
      </div>

      {isError ? (
        <div className="card text-ink-300">
          Backend is not available or you are not signed in yet.
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="aspect-[3/4] skeleton rounded-xl" />
          ))}
        </div>
      ) : data?.items?.length ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {data.items.map((result: any) => (
            <ResultCard
              key={result.id}
              result={result}
              onDelete={handleDelete}
              isDeleting={deleteMutation.isPending}
            />
          ))}
        </div>
      ) : (
        <div className="card flex flex-col items-center justify-center min-h-[320px] text-center">
          <div className="w-12 h-12 rounded-full bg-surface-3 flex items-center justify-center mb-4">
            <ImageIcon size={20} className="text-ink-300" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink-50">
            No results yet
          </h2>
          <p className="text-sm text-ink-400 mt-2 max-w-sm">
            Your generated images will appear here after a job completes.
          </p>
        </div>
      )}
    </div>
  );
}
