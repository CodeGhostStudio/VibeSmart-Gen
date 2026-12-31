export type VibeSmartCategory =
  | "JS Libraries"
  | "UI/UX Themes"
  | "Prompts"
  | "Markdowns"
  | "Agent Skills"
  | "AI Tools";

export const VIBESMART_CATEGORIES: VibeSmartCategory[] = [
  "JS Libraries",
  "UI/UX Themes",
  "Prompts",
  "Markdowns",
  "Agent Skills",
  "AI Tools",
];

export interface LibraryEntry {
  id: string;
  title: string;
  creator: string;
  description: string;
  category: VibeSmartCategory;
  url: string;
  tags: string[];
  coverImageIdea: string;
}

export interface FormatBatch {
  id: string;
  createdAt: string;
  rawInput: string;
  entries: LibraryEntry[];
}

export type ActiveTab = "workspace" | "batches" | "schema" | "guide";
export type OutputViewMode = "cards" | "markdown" | "json";
