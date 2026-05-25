"use client";

import { ChangeEvent, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  HelpCircle,
  ImagePlus,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { GenerationResult } from "@/components/generator/generation-result";
import { JobStatusPoller } from "@/components/generator/job-status-poller";

type GenerationMode = "flux2_multi_reference" | "flux_pulid_lora";
type Flux2ModelId = "flux-2-pro" | "flux-2-pro-preview" | "flux-2-max";
type ReferenceFidelity = "balanced" | "strict";

const MODES: Array<{
  id: GenerationMode;
  label: string;
  description: string;
}> = [
  {
    id: "flux2_multi_reference",
    label: "Flux2 API",
    description: "Fast reference-first mode for the production MVP.",
  },
  {
    id: "flux_pulid_lora",
    label: "Flux PuLID + LoRA",
    description: "Local GPU mode for stronger identity control when LoRA is ready.",
  },
];

const SCENE_PRESETS = [
  { label: "City night", prompt: "neon-lit city street at night, rain-soaked pavement, cinematic" },
  { label: "Golden hour", prompt: "golden hour sunset on a rooftop, warm orange light, editorial" },
  { label: "Studio", prompt: "minimalist white studio, soft box lighting, fashion photography" },
  { label: "Forest", prompt: "misty old-growth forest, dappled morning light, atmospheric" },
  { label: "Beach", prompt: "deserted beach at dawn, cool blue light, cinematic wide" },
  { label: "Luxury interior", prompt: "luxury penthouse interior, designer furniture, warm ambient" },
];

const STYLE_OPTIONS = ["Reference only", "Photorealistic", "Editorial", "Cinematic", "Documentary", "Fashion"];
const LIGHTING_OPTIONS = ["Reference only", "Natural", "Golden hour", "Studio soft", "Dramatic", "Neon", "Candlelight"];
const FLUX2_MODEL_OPTIONS: Array<{
  id: Flux2ModelId;
  label: string;
  hint: string;
}> = [
  { id: "flux-2-pro-preview", label: "Pro preview", hint: "Best current balance for tests" },
  { id: "flux-2-pro", label: "Pro stable", hint: "Stable production baseline" },
  { id: "flux-2-max", label: "Max quality", hint: "Highest quality, expensive final-pass mode" },
];
const FIDELITY_OPTIONS: Array<{
  id: ReferenceFidelity;
  label: string;
  hint: string;
}> = [
  { id: "strict", label: "Strict reference lock", hint: "Preserve outfit, pose, body shape, hands, and scene details" },
  { id: "balanced", label: "Balanced", hint: "More creative freedom, less exact detail preservation" },
];

const ASPECT_OPTIONS = [
  {
    id: "1:1",
    label: "Square",
    resolution: "1024 x 1024",
    width: 1024,
    height: 1024,
    hint: "Profile, feed, balanced crops",
    cost: "Base compute",
  },
  {
    id: "9:16",
    label: "Vertical",
    resolution: "832 x 1472",
    width: 832,
    height: 1472,
    hint: "Stories, Reels, TikTok, mobile",
    cost: "Higher compute",
  },
  {
    id: "16:9",
    label: "Wide",
    resolution: "1472 x 832",
    width: 1472,
    height: 832,
    hint: "Website hero, YouTube, landscape",
    cost: "Higher compute",
  },
  {
    id: "4:5",
    label: "Portrait feed",
    resolution: "1024 x 1280",
    width: 1024,
    height: 1280,
    hint: "Instagram portrait posts",
    cost: "Medium compute",
  },
  {
    id: "3:4",
    label: "Classic portrait",
    resolution: "960 x 1280",
    width: 960,
    height: 1280,
    hint: "Portrait photos, body shots",
    cost: "Medium compute",
  },
  {
    id: "4:3",
    label: "Classic landscape",
    resolution: "1280 x 960",
    width: 1280,
    height: 960,
    hint: "Camera-like horizontal photos",
    cost: "Medium compute",
  },
] as const;

function FieldHelp({ text }: { text: string }) {
  return (
    <span className="relative inline-flex group">
      <HelpCircle size={14} className="text-ink-500 group-hover:text-accent" />
      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-64 -translate-x-1/2 rounded-lg border border-surface-3 bg-ink-900 px-3 py-2 text-xs leading-relaxed text-ink-300 shadow-xl group-hover:block">
        {text}
      </span>
    </span>
  );
}

function LabelWithHelp({ label, help }: { label: string; help: string }) {
  return (
    <div className="mb-2 flex items-center gap-1.5">
      <label className="label mb-0">{label}</label>
      <FieldHelp text={help} />
    </div>
  );
}

export default function GeneratePage() {
  const [mode, setMode] = useState<GenerationMode>("flux2_multi_reference");
  const [selectedCharId, setSelectedCharId] = useState<string>("");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState(
    "deformed face, distorted face, different person, bad anatomy, extra fingers, blurry face"
  );
  const [style, setStyle] = useState("Reference only");
  const [lighting, setLighting] = useState("Reference only");
  const [flux2ModelId, setFlux2ModelId] = useState<Flux2ModelId>("flux-2-pro-preview");
  const [referenceFidelity, setReferenceFidelity] = useState<ReferenceFidelity>("strict");
  const [aspectRatio, setAspectRatio] = useState<(typeof ASPECT_OPTIONS)[number]["id"]>("1:1");
  const [steps, setSteps] = useState(30);
  const [strength, setStrength] = useState(0.75);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const { data: characters } = useQuery({
    queryKey: ["characters"],
    queryFn: () => api.get("/characters").then((response) => response.data),
  });

  const activeMode = useMemo(() => MODES.find((item) => item.id === mode) ?? MODES[0], [mode]);
  const selectedAspect = useMemo(
    () => ASPECT_OPTIONS.find((item) => item.id === aspectRatio) ?? ASPECT_OPTIONS[0],
    [aspectRatio]
  );
  const selectedCharacter = useMemo(
    () => characters?.items?.find((character: any) => character.id === selectedCharId),
    [characters?.items, selectedCharId]
  );
  const modeStatus = selectedCharacter
    ? mode === "flux2_multi_reference"
      ? selectedCharacter.flux2_profile_status
      : selectedCharacter.lora_status
    : undefined;
  const modeUnavailable = Boolean(selectedCharacter && modeStatus !== "ready");

  const generateMutation = useMutation({
    mutationFn: async () => {
      if (!referenceFile) {
        throw new Error("Reference photo is required");
      }

      const formData = new FormData();
      formData.append("files", referenceFile);
      const { data: uploaded } = await api.post("/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const referenceImageKey = uploaded.file_ids?.[0]?.s3_key;
      if (!referenceImageKey) {
        throw new Error("Reference photo upload failed");
      }

      const optionalPromptParts = [
        prompt.trim(),
        style !== "Reference only" ? `style: ${style}` : "",
        lighting !== "Reference only" ? `lighting: ${lighting}` : "",
      ].filter(Boolean);

      const { data } = await api.post("/generate", {
        character_id: selectedCharId,
        generation_mode: mode,
        reference_image_key: referenceImageKey,
        prompt: optionalPromptParts.join(", "),
        negative_prompt: negativePrompt,
        aspect_ratio: selectedAspect.id,
        output_width: selectedAspect.width,
        output_height: selectedAspect.height,
        flux2_model_id: flux2ModelId,
        reference_fidelity: referenceFidelity,
        steps,
        identity_strength: strength,
      });
      return data;
    },
    onSuccess: (data) => {
      setActiveJobId(data.job_id);
      toast("Generation started", { icon: "AI" });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || error?.message || "Failed to start generation");
    },
  });

  const handleReferenceChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setReferenceFile(file);
    if (referencePreview) URL.revokeObjectURL(referencePreview);
    setReferencePreview(URL.createObjectURL(file));
  };

  const clearReference = () => {
    setReferenceFile(null);
    if (referencePreview) URL.revokeObjectURL(referencePreview);
    setReferencePreview(null);
  };

  const handleGenerate = () => {
    if (!selectedCharId) {
      toast.error("Select a character first");
      return;
    }
    if (!referenceFile) {
      toast.error("Upload a reference photo");
      return;
    }
    if (modeUnavailable) {
      toast.error(`${activeMode.label} is not ready for this character yet`);
      return;
    }
    generateMutation.mutate();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-black text-ink-50 mb-1">Generate</h1>
        <p className="text-ink-400 text-sm font-body">
          Select a character and a reference photo. Extra instructions are optional.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1fr_460px] gap-8">
        <div>
          {activeJobId && !result ? (
            <JobStatusPoller
              jobId={activeJobId}
              mode={mode}
              onComplete={(data) => {
                setResult(data);
                setActiveJobId(null);
              }}
              onError={(error) => {
                setActiveJobId(null);
                const message =
                  typeof error === "string"
                    ? error
                    : error?.response?.data?.detail || error?.message || "Generation failed";
                toast.error(message);
              }}
            />
          ) : result ? (
            <GenerationResult result={result} onReset={() => setResult(null)} />
          ) : (
            <div className="aspect-[3/4] max-h-[640px] rounded-xl border-2 border-dashed border-surface-3 flex flex-col items-center justify-center gap-4 text-center p-8">
              <div className="w-16 h-16 rounded-full bg-surface-2 border border-surface-3 flex items-center justify-center">
                <Sparkles size={24} className="text-ink-400" />
              </div>
              <div>
                <p className="text-ink-300 font-medium font-body">Your result will appear here</p>
                <p className="text-ink-500 text-sm font-body mt-1">
                  {activeMode.label}: {activeMode.description}
                </p>
                <p className="text-ink-500 text-xs font-body mt-2">
                  Output: {selectedAspect.label}, {selectedAspect.resolution}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <LabelWithHelp
              label="Generation mode"
              help="Flux2 uses the uploaded character photos plus the scene reference. LoRA uses the per-character LoRA track, so it only works after that track is ready."
            />
            <div className="grid grid-cols-2 gap-2">
              {MODES.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setMode(item.id)}
                  className={[
                    "rounded-lg border px-3 py-3 text-left transition-all",
                    mode === item.id
                      ? "border-accent bg-accent/10 text-ink-50"
                      : "border-surface-3 bg-surface-2 text-ink-400 hover:text-ink-100",
                  ].join(" ")}
                >
                  <span className="block text-sm font-semibold font-body">{item.label}</span>
                  <span className="block text-xs font-body mt-1 leading-snug">{item.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <LabelWithHelp
              label="Character"
              help="This is the identity profile that should appear in the reference scene."
            />
            <div className="relative">
              <select
                value={selectedCharId}
                onChange={(event) => setSelectedCharId(event.target.value)}
                className="input appearance-none pr-10"
              >
                <option value="">Select a character...</option>
                {characters?.items?.map((character: any) => (
                  <option key={character.id} value={character.id}>
                    {character.name} - Flux2: {character.flux2_profile_status ?? "unknown"}, LoRA: {character.lora_status ?? "unknown"}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none"
              />
            </div>
            {selectedCharacter && (
              <div className="mt-3 rounded-lg border border-surface-3 bg-surface-2 p-3">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full border border-green-400/30 bg-green-400/10 px-2 py-1 text-[11px] font-mono uppercase tracking-wider text-green-300">
                    Flux2: {selectedCharacter.flux2_profile_status ?? "unknown"}
                  </span>
                  <span className="rounded-full border border-surface-3 bg-ink-900/30 px-2 py-1 text-[11px] font-mono uppercase tracking-wider text-ink-300">
                    Embedding: {selectedCharacter.embedding_status ?? "unknown"}
                  </span>
                  <span className="rounded-full border border-surface-3 bg-ink-900/30 px-2 py-1 text-[11px] font-mono uppercase tracking-wider text-ink-300">
                    LoRA: {selectedCharacter.lora_status ?? "unknown"}
                  </span>
                </div>
                {modeUnavailable && (
                  <p className="mt-2 text-xs text-amber-300 font-body">
                    {activeMode.label} cannot run yet for this character. Use the ready track or wait until this track is ready.
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <LabelWithHelp
              label="Reference photo"
              help="This is the target scene. If you add no instructions, the system should place the selected character into this reference while keeping the pose, camera angle, lighting, atmosphere, and background."
            />
            {referencePreview ? (
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-surface-3">
                <img src={referencePreview} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={clearReference}
                  className="absolute right-3 top-3 w-8 h-8 rounded-full bg-ink-900/80 text-ink-100 flex items-center justify-center hover:bg-red-500"
                  aria-label="Remove reference photo"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <label className="relative border-2 border-dashed border-surface-4 hover:border-accent/60 rounded-xl p-8 text-center cursor-pointer flex flex-col items-center gap-3 transition-all">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleReferenceChange}
                  className="sr-only"
                />
                <div className="w-12 h-12 rounded-full bg-surface-2 border border-surface-3 flex items-center justify-center">
                  <ImagePlus size={20} className="text-ink-300" />
                </div>
                <div>
                  <p className="text-sm text-ink-200 font-medium font-body">Upload scene reference</p>
                  <p className="text-xs text-ink-500 font-body mt-1">
                    Composition, lighting, atmosphere, pose, and background anchor
                  </p>
                </div>
              </label>
            )}
          </div>

          <div>
            <LabelWithHelp
              label="Scene instructions (optional)"
              help="Use this only when you want to change or clarify something: for example replace a cup, change hair color, keep the same outfit, or make the scene more cinematic. Leave it empty to follow the reference photo."
            />
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Optional: describe only what should change or be emphasized..."
              rows={3}
              className="input resize-none"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SCENE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => setPrompt(preset.prompt)}
                  className="px-3 py-1 rounded-full bg-surface-2 border border-surface-3 text-xs text-ink-400 hover:text-ink-100 hover:border-surface-4 transition-all font-body"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <LabelWithHelp
              label="Format and resolution"
              help="The format controls image shape and output size. Larger resolutions usually cost more compute and take longer, so this is saved as part of every generation."
            />
            <div className="grid grid-cols-2 gap-2">
              {ASPECT_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  onClick={() => setAspectRatio(option.id)}
                  className={[
                    "rounded-lg border px-3 py-3 text-left transition-all",
                    aspectRatio === option.id
                      ? "border-accent bg-accent/10 text-ink-50"
                      : "border-surface-3 bg-surface-2 text-ink-400 hover:text-ink-100",
                  ].join(" ")}
                >
                  <span className="block text-sm font-semibold font-body">
                    {option.label} {option.id}
                  </span>
                  <span className="block text-xs font-mono mt-1 text-ink-400">{option.resolution}</span>
                  <span className="block text-xs font-body mt-1 text-ink-500">{option.hint}</span>
                  <span className="block text-[11px] font-mono uppercase tracking-wider mt-2 text-accent">
                    {option.cost}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {mode === "flux2_multi_reference" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <LabelWithHelp
                  label="Quality model"
                  help="Pro preview is usually best for testing current FLUX.2 quality. Max quality may preserve detail better but costs more."
                />
                <div className="relative">
                  <select
                    value={flux2ModelId}
                    onChange={(event) => setFlux2ModelId(event.target.value as Flux2ModelId)}
                    className="input appearance-none pr-8 text-sm"
                  >
                    {FLUX2_MODEL_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
                </div>
                <p className="mt-1 text-xs text-ink-500 font-body">
                  {FLUX2_MODEL_OPTIONS.find((option) => option.id === flux2ModelId)?.hint}
                </p>
                {flux2ModelId === "flux-2-max" && (
                  <p className="mt-1 text-xs text-amber-300 font-body">
                    Use for final candidates. It can cost much more per generation.
                  </p>
                )}
              </div>

              <div>
                <LabelWithHelp
                  label="Reference lock"
                  help="Strict lock tells the model to preserve the reference outfit, body silhouette, pose, hands, background, and small visual details."
                />
                <div className="relative">
                  <select
                    value={referenceFidelity}
                    onChange={(event) => setReferenceFidelity(event.target.value as ReferenceFidelity)}
                    className="input appearance-none pr-8 text-sm"
                  >
                    {FIDELITY_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
                </div>
                <p className="mt-1 text-xs text-ink-500 font-body">
                  {FIDELITY_OPTIONS.find((option) => option.id === referenceFidelity)?.hint}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <LabelWithHelp
                label="Style"
                help="Optional visual direction. Reference only means the system follows the uploaded reference instead of forcing a style."
              />
              <div className="relative">
                <select
                  value={style}
                  onChange={(event) => setStyle(event.target.value)}
                  className="input appearance-none pr-8 text-sm"
                >
                  {STYLE_OPTIONS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
              </div>
            </div>
            <div>
              <LabelWithHelp
                label="Lighting"
                help="Optional lighting direction. Reference only keeps the lighting from the uploaded scene."
              />
              <div className="relative">
                <select
                  value={lighting}
                  onChange={(event) => setLighting(event.target.value)}
                  className="input appearance-none pr-8 text-sm"
                >
                  {LIGHTING_OPTIONS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <label className="label mb-0">Identity strength</label>
                  <FieldHelp text="How strongly the selected character identity should be preserved. Closer to 0.50 allows more scene freedom. Closer to 1.00 protects face and body identity more aggressively." />
                </div>
                <span className="text-xs font-mono text-accent">{strength.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.0}
                step={0.01}
                value={strength}
                onChange={(event) => setStrength(parseFloat(event.target.value))}
                className="w-full accent-accent"
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <label className="label mb-0">Quality steps</label>
                  <FieldHelp text="How many diffusion steps the model uses. Lower values are faster and cheaper. Higher values may improve detail, but take longer and can cost more." />
                </div>
                <span className="text-xs font-mono text-accent">{steps}</span>
              </div>
              <input
                type="range"
                min={20}
                max={50}
                step={5}
                value={steps}
                onChange={(event) => setSteps(parseInt(event.target.value))}
                className="w-full accent-accent"
              />
            </div>
          </div>

          <details className="group">
            <summary className="text-xs text-ink-500 hover:text-ink-300 cursor-pointer font-body select-none">
              Advanced: negative prompt
            </summary>
            <textarea
              value={negativePrompt}
              onChange={(event) => setNegativePrompt(event.target.value)}
              rows={2}
              className="input resize-none text-xs mt-2"
            />
          </details>

          <button
            onClick={handleGenerate}
            disabled={generateMutation.isPending || !!activeJobId || modeUnavailable}
            className="btn-primary w-full justify-center py-4 text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generateMutation.isPending || activeJobId ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                {activeJobId ? "Generating..." : "Uploading..."}
              </>
            ) : (
              <>
                <Upload size={18} />
                Generate with {activeMode.label}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
