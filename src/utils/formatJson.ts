import type { LibraryEntry } from "../types";

export interface VibeSmartImportItem {
  name: string;
  category: string;
  description: string;
  url: string;
}

export function toVibeSmartImportItems(entries: LibraryEntry[]): VibeSmartImportItem[] {
  return entries.map((entry) => ({
    name: entry.title,
    category: entry.category,
    description: entry.description,
    url: entry.url,
  }));
}

export function formatAllEntriesImportJson(entries: LibraryEntry[]): string {
  return JSON.stringify(toVibeSmartImportItems(entries), null, 2);
}
