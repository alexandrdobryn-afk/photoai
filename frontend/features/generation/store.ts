import { create } from "zustand";

interface GenerationState {
  selectedCharacterId: string | null;
  prompt: string;
  style: string;
  lighting: string;
  steps: number;
  identityStrength: number;
  activeJobId: string | null;

  setCharacterId: (id: string) => void;
  setPrompt: (p: string) => void;
  setStyle: (s: string) => void;
  setLighting: (l: string) => void;
  setSteps: (n: number) => void;
  setIdentityStrength: (v: number) => void;
  setActiveJobId: (id: string | null) => void;
  reset: () => void;
}

const defaults = {
  selectedCharacterId: null,
  prompt: "",
  style: "Photorealistic",
  lighting: "Natural",
  steps: 30,
  identityStrength: 0.75,
  activeJobId: null,
};

export const useGenerationStore = create<GenerationState>((set) => ({
  ...defaults,
  setCharacterId: (id) => set({ selectedCharacterId: id }),
  setPrompt: (prompt) => set({ prompt }),
  setStyle: (style) => set({ style }),
  setLighting: (lighting) => set({ lighting }),
  setSteps: (steps) => set({ steps }),
  setIdentityStrength: (identityStrength) => set({ identityStrength }),
  setActiveJobId: (activeJobId) => set({ activeJobId }),
  reset: () => set(defaults),
}));
