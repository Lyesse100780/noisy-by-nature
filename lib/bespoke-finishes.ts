export const finishCategories = [
  { id: "tolex", label: "Tolex", description: "The original Noisy by Nature finishes." },
  { id: "faux-skins", label: "Faux Skins", description: "Animal-inspired imitation finishes." },
  { id: "japanese-patterns", label: "Japanese Patterns", description: "Japanese-inspired patterns." },
] as const;

export type FinishCategory = typeof finishCategories[number]["id"];

type FinishOption = {
  id: string;
  label: string;
  category: FinishCategory;
  texture: string;
  accent: string;
  surface?: "Gloss" | "Matte";
};

export const finishOptions = [
  { id: "coral-dust", label: "Coral Dust", category: "tolex", texture: "/images/tolex-samples/coral-dust.jpeg", accent: "#c88375" },
  { id: "sagebloom", label: "Sagebloom", category: "tolex", texture: "/images/tolex-samples/sagebloom.jpeg", accent: "#b99468" },
  { id: "ash-trail", label: "Ash Trail", category: "tolex", texture: "/images/tolex-samples/ash-trail.jpeg", accent: "#cfc2aa" },
  { id: "oxblood-mesa", label: "Oxblood Mesa", category: "tolex", texture: "/images/tolex-samples/oxblood-mesa.jpeg", accent: "#6d2526" },
  { id: "frontier-green", label: "Frontier Green", category: "tolex", texture: "/images/tolex-samples/frontier-green.jpeg", accent: "#314a36" },
  { id: "burnt-leather", label: "Burnt Leather", category: "tolex", texture: "/images/tolex-samples/burnt-leather.jpeg", accent: "#8b4b2d" },
  { id: "deep-black", label: "Back to Black", category: "tolex", texture: "/images/tolex-samples/back-to-black.jpeg", accent: "#14110f" },
  { id: "gator-cognac", label: "Gator Cognac", category: "faux-skins", texture: "/images/tolex-samples/gator-cognac.jpeg", accent: "#a84c20", surface: "Gloss" },
  { id: "gator-black", label: "Gator Black", category: "faux-skins", texture: "/images/tolex-samples/gator-black.jpeg", accent: "#262421", surface: "Gloss" },
  { id: "snake", label: "Snake", category: "faux-skins", texture: "/images/tolex-samples/snake.jpeg", accent: "#9b8a71", surface: "Matte" },
  { id: "wine-taurus", label: "Wine Taurus", category: "faux-skins", texture: "/images/tolex-samples/wine-taurus.jpeg", accent: "#71362e" },
  { id: "black-elephant", label: "Black Elephant", category: "faux-skins", texture: "/images/tolex-samples/black-elephant.jpeg", accent: "#18262c" },
  { id: "japanese-waves", label: "Japanese Waves", category: "japanese-patterns", texture: "/images/tolex-samples/japanese-waves.jpeg", accent: "#373c4c" },
] as const satisfies readonly FinishOption[];

export type CaseFinish = typeof finishOptions[number]["id"];

export const finishLabel = (option: { label: string; surface?: string }) =>
  option.surface ? `${option.label} — ${option.surface}` : option.label;

export const finishCategoryLabel = (id: FinishCategory) =>
  finishCategories.find((category) => category.id === id)!.label;
