"use client";

import { Download, RefreshCw, Share2 } from "lucide-react";

interface GenerationResultProps {
  result: {
    id: string;
    image_url: string;
    prompt?: string;
  };
  onReset: () => void;
}

export function GenerationResult({ result, onReset }: GenerationResultProps) {
  const handleDownload = async () => {
    const res = await fetch(result.image_url);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `photoai-${result.id}.jpg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden bg-surface-1">
        <img
          src={result.image_url}
          alt="Generated result"
          className="w-full object-cover"
        />
      </div>

      <div className="flex items-center gap-3">
        <button onClick={handleDownload} className="btn-primary flex-1 justify-center">
          <Download size={16} />
          Download
        </button>
        <button onClick={onReset} className="btn-secondary flex-1 justify-center">
          <RefreshCw size={16} />
          Generate again
        </button>
        <button className="btn-ghost px-3 py-3">
          <Share2 size={16} />
        </button>
      </div>

      {result.prompt && (
        <p className="text-xs text-ink-500 font-body border-t border-surface-3 pt-3">
          {result.prompt}
        </p>
      )}
    </div>
  );
}
