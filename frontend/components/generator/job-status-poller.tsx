"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

interface JobStatusPollerProps {
  jobId: string;
  mode?: string;
  onComplete: (data: any) => void;
  onError: (error: any) => void;
  intervalMs?: number;
}

export function JobStatusPoller({
  jobId,
  mode,
  onComplete,
  onError,
  intervalMs = 2000,
}: JobStatusPollerProps) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [status, setStatus] = useState("starting");
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();

    const poll = async () => {
      try {
        const { data } = await api.get(`/jobs/${jobId}/status`);
        setStatus(data.status ?? "unknown");
        setElapsed(Math.floor((Date.now() - startedAt) / 1000));

        if (data.status === "done") {
          if (intervalRef.current) clearInterval(intervalRef.current);
          onComplete(data.result);
        } else if (data.status === "error") {
          if (intervalRef.current) clearInterval(intervalRef.current);
          onError(data.error);
        }
      } catch (err) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        onError(err);
      }
    };

    poll();
    intervalRef.current = setInterval(poll, intervalMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [jobId, intervalMs, onComplete, onError]);

  const steps =
    mode === "flux2_multi_reference"
      ? [
          "Sending reference package to Flux2 API",
          "Waiting in BFL queue",
          "Rendering reference-scene edit",
          "Saving result to your gallery",
        ]
      : [
          "Loading identity embedding",
          "Applying PuLID + LoRA identity track",
          "Diffusion sampling",
          "Face restore + upscale",
        ];

  return (
    <div className="aspect-[3/4] max-h-[600px] rounded-xl bg-surface-1 border border-surface-3 flex flex-col items-center justify-center gap-6 p-8">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full border-2 border-surface-3" />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-accent animate-spin" />
        <div
          className="absolute inset-2 rounded-full border-2 border-transparent border-t-accent/40 animate-spin"
          style={{ animationDuration: "1.5s" }}
        />
      </div>

      <div className="text-center space-y-2">
        <p className="text-ink-100 font-medium font-body">Generating your image</p>
        <p className="text-ink-500 text-sm font-body">
          {mode === "flux2_multi_reference"
            ? "Waiting for Flux2 API result"
            : "Applying identity lock - rendering scene"}
        </p>
        <p className="text-ink-600 text-xs font-mono">job/{jobId.slice(0, 8)}</p>
        <p className="text-ink-600 text-xs font-mono">
          status/{status} - {elapsed}s
        </p>
      </div>

      <div className="w-full space-y-2 mt-2">
        {steps.map((step, index) => (
          <div key={step} className="flex items-center gap-3">
            <div
              className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse"
              style={{ animationDelay: `${index * 0.3}s` }}
            />
            <span className="text-xs text-ink-500 font-body">{step}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
