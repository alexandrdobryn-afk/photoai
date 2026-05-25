"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X, AlertCircle, CheckCircle } from "lucide-react";
import { clsx } from "clsx";
import { motion, AnimatePresence } from "framer-motion";

interface UploadedFile {
  file: File;
  preview: string;
  status: "pending" | "uploading" | "done" | "error";
  id: string;
}

interface PhotoUploadZoneProps {
  onFilesChange: (files: File[]) => void;
  maxFiles?: number;
  minFiles?: number;
}

export function PhotoUploadZone({
  onFilesChange,
  maxFiles = 10,
  minFiles = 3,
}: PhotoUploadZoneProps) {
  const [uploads, setUploads] = useState<UploadedFile[]>([]);

  const onDrop = useCallback(
    (accepted: File[]) => {
      const remaining = maxFiles - uploads.length;
      const toAdd = accepted.slice(0, remaining).map((file) => ({
        file,
        preview: URL.createObjectURL(file),
        status: "pending" as const,
        id: Math.random().toString(36).slice(2),
      }));
      const next = [...uploads, ...toAdd];
      setUploads(next);
      onFilesChange(next.map((u) => u.file));
    },
    [uploads, maxFiles, onFilesChange]
  );

  const remove = (id: string) => {
    const next = uploads.filter((u) => u.id !== id);
    setUploads(next);
    onFilesChange(next.map((u) => u.file));
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"] },
    maxFiles: maxFiles - uploads.length,
    disabled: uploads.length >= maxFiles,
  });

  const count = uploads.length;
  const ready = count >= minFiles;

  return (
    <div className="space-y-4">
      {/* Status bar */}
      <div className="flex items-center justify-between text-sm font-body">
        <span className="text-ink-400">
          {count} / {maxFiles} photos
        </span>
        {ready ? (
          <span className="flex items-center gap-1.5 text-green-400">
            <CheckCircle size={14} />
            Ready to process
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-ink-400">
            <AlertCircle size={14} />
            Need {minFiles - count} more photo{minFiles - count !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-surface-3 rounded-full overflow-hidden">
        <div
          className="h-full bg-accent rounded-full transition-all duration-300"
          style={{ width: `${Math.min((count / maxFiles) * 100, 100)}%` }}
        />
      </div>

      {/* Drop zone */}
      {uploads.length < maxFiles && (
        <div
          {...getRootProps()}
          className={clsx(
            "relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-200",
            isDragActive
              ? "border-accent/60 bg-accent/5"
              : "border-surface-4 hover:border-surface-4 hover:bg-surface-2"
          )}
        >
          <input {...getInputProps()} />
          <Upload
            size={28}
            className={clsx(
              "mx-auto mb-3 transition-colors",
              isDragActive ? "text-accent" : "text-ink-400"
            )}
          />
          <p className="text-ink-200 font-medium font-body text-sm mb-1">
            {isDragActive ? "Drop photos here" : "Drag & drop photos"}
          </p>
          <p className="text-ink-500 text-xs font-body">
            or click to browse · JPG, PNG, WEBP · max {maxFiles} files
          </p>
        </div>
      )}

      {/* Preview grid */}
      {uploads.length > 0 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
          <AnimatePresence>
            {uploads.map((u) => (
              <motion.div
                key={u.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="relative aspect-square rounded-lg overflow-hidden group"
              >
                <img
                  src={u.preview}
                  alt=""
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-ink-900/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(u.id);
                  }}
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-ink-900/80 text-ink-200 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/80 hover:text-white"
                >
                  <X size={12} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Tips */}
      <div className="bg-surface-2 rounded-lg p-4 space-y-1.5">
        <p className="text-xs font-semibold text-ink-300 font-mono uppercase tracking-wider mb-2">
          Tips for best results
        </p>
        {[
          "Include at least one full-body photo",
          "Different angles: front, side, 3/4 view",
          "Good lighting — avoid heavy filters",
          "Solo photos work best (no groups)",
        ].map((tip) => (
          <p key={tip} className="text-xs text-ink-400 font-body flex items-start gap-2">
            <span className="text-accent mt-0.5">→</span>
            {tip}
          </p>
        ))}
      </div>
    </div>
  );
}
