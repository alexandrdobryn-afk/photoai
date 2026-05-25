export const demoCharacters = [
  {
    id: "demo-alex",
    name: "Alex profile",
    thumbnail_url:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=900&q=80",
    status: "ready",
    flux2_profile_status: "ready",
    embedding_status: "demo",
    lora_status: "planned",
    photo_count: 12,
    lora_error_message:
      "Demo mode does not train LoRA. Connect the backend to run real character training.",
  },
  {
    id: "demo-tanya",
    name: "Tanya test",
    thumbnail_url:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80",
    status: "ready",
    flux2_profile_status: "ready",
    embedding_status: "demo",
    lora_status: "planned",
    photo_count: 9,
  },
];

export const demoResults = [
  {
    id: "demo-result-1",
    character_name: "Alex profile",
    image_url:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1200&q=85",
    created_at: "2026-05-25T10:00:00.000Z",
    prompt: "Demo result. Real generation is disabled on this deployment.",
    generation_mode: "demo",
    aspect_ratio: "4:5",
    output_width: 1024,
    output_height: 1280,
  },
  {
    id: "demo-result-2",
    character_name: "Tanya test",
    image_url:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1200&q=85",
    created_at: "2026-05-25T10:05:00.000Z",
    prompt: "Demo result. Connect the backend for real API generation.",
    generation_mode: "demo",
    aspect_ratio: "9:16",
    output_width: 832,
    output_height: 1472,
  },
];

export const demoGeneratedResult = {
  id: "demo-generated",
  character_name: "Demo character",
  image_url:
    "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1200&q=85",
  created_at: new Date().toISOString(),
  prompt:
    "Demo generation preview. No external AI API was called on this deployment.",
  generation_mode: "demo",
  aspect_ratio: "4:5",
  output_width: 1024,
  output_height: 1280,
};
