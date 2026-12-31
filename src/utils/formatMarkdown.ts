import type { LibraryEntry } from "../types";

export function formatSingleEntryMarkdown(entry: LibraryEntry, index: number): string {
  const num = index + 1;
  const tagsLine = entry.tags.join(", ");
  return [
    "---",
    `### ${num}. ${entry.title}`,
    `* **Title:** ${entry.title}`,
    `* **Creator / Source:** ${entry.creator}`,
    `* **Description:** ${entry.description}`,
    `* **Category:** ${entry.category}`,
    `* **URL:** ${entry.url}`,
    `* **Tags / Features:** ${tagsLine}`,
    `* **Cover Image Idea:** ${entry.coverImageIdea}`,
    "---",
  ].join("\n");
}

export function formatAllEntriesMarkdown(entries: LibraryEntry[]): string {
  return entries
    .map((entry, index) => formatSingleEntryMarkdown(entry, index))
    .join("\n\n");
}
