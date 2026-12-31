import { useState } from "react";
import { Check, Copy, ExternalLink, Pencil, Trash2, X } from "lucide-react";
import {
  VIBESMART_CATEGORIES,
  type LibraryEntry,
  type VibeSmartCategory,
} from "../types";
import { formatSingleEntryMarkdown } from "../utils/formatMarkdown";

interface EntryCardProps {
  entry: LibraryEntry;
  index: number;
  onUpdate: (updated: LibraryEntry) => void;
  onDelete: (id: string) => void;
}

export function EntryCard({ entry, index, onUpdate, onDelete }: EntryCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [draftTitle, setDraftTitle] = useState(entry.title);
  const [draftCreator, setDraftCreator] = useState(entry.creator);
  const [draftDescription, setDraftDescription] = useState(entry.description);
  const [draftCategory, setDraftCategory] = useState<VibeSmartCategory>(entry.category);
  const [draftUrl, setDraftUrl] = useState(entry.url);
  const [draftTagsText, setDraftTagsText] = useState(entry.tags.join(", "));
  const [draftCoverIdea, setDraftCoverIdea] = useState(entry.coverImageIdea);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1500);
    } catch {
      // Clipboard API fallback ignored if denied
    }
  };

  const startEditing = () => {
    setDraftTitle(entry.title);
    setDraftCreator(entry.creator);
    setDraftDescription(entry.description);
    setDraftCategory(entry.category);
    setDraftUrl(entry.url);
    setDraftTagsText(entry.tags.join(", "));
    setDraftCoverIdea(entry.coverImageIdea);
    setIsEditing(true);
  };

  const saveEdit = () => {
    const parsedTags = draftTagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 5);

    const normalizedUrl = draftUrl.trim();
    const safeUrl =
      normalizedUrl.startsWith("http://") || normalizedUrl.startsWith("https://")
        ? normalizedUrl
        : "https://";

    onUpdate({
      ...entry,
      title: draftTitle.trim() || entry.title,
      creator: draftCreator.trim() || "Community",
      description: draftDescription.trim() || entry.description,
      category: draftCategory,
      url: safeUrl,
      tags: parsedTags.length > 0 ? parsedTags : entry.tags,
      coverImageIdea: draftCoverIdea.trim() || entry.coverImageIdea,
    });
    setIsEditing(false);
  };

  const entryNumber = String(index + 1).padStart(2, "0");
  const hasRealUrl = entry.url !== "https://" && entry.url.length > 8;

  if (isEditing) {
    return (
      <article className="bg-white border border-blue-300 rounded-xl p-6 transition-colors">
        <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-200">
          <h3 className="font-display text-base font-semibold text-slate-900 tabular-nums">
            {entryNumber}. Edit CMS Entry
          </h3>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Cancel
            </button>
            <button
              type="button"
              onClick={saveEdit}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Save Changes
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">Title</span>
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Creator / Source
            </span>
            <input
              type="text"
              value={draftCreator}
              onChange={(e) => setDraftCreator(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">Category</span>
            <select
              value={draftCategory}
              onChange={(e) => setDraftCategory(e.target.value as VibeSmartCategory)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
            >
              {VIBESMART_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">URL</span>
            <input
              type="url"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://"
              className="w-full px-3 py-2 text-sm font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Description (1–2 sentences)
            </span>
            <textarea
              rows={2}
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white resize-y"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Tags / Features (comma-separated, 3–5)
            </span>
            <input
              type="text"
              value={draftTagsText}
              onChange={(e) => setDraftTagsText(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Cover Image Idea
            </span>
            <input
              type="text"
              value={draftCoverIdea}
              onChange={(e) => setDraftCoverIdea(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </label>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 transition-colors hover:border-slate-300">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span className="font-mono tabular-nums text-slate-400">{entryNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700">{entry.category}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.creator}</span>
          </div>
          <h3 className="font-display text-lg font-semibold text-slate-900 tracking-tight">
            {entry.title}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => copyText("markdown", formatSingleEntryMarkdown(entry, index))}
            className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === "markdown" ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Copy Entry</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={startEditing}
            aria-label={`Edit ${entry.title}`}
            className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(entry.id)}
            aria-label={`Remove ${entry.title}`}
            className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <dl className="mt-4 divide-y divide-slate-100 text-sm">
        <FieldRow
          label="Title"
          value={entry.title}
          copied={copiedKey === "title"}
          onCopy={() => copyText("title", entry.title)}
        />
        <FieldRow
          label="Creator / Source"
          value={entry.creator}
          copied={copiedKey === "creator"}
          onCopy={() => copyText("creator", entry.creator)}
        />
        <FieldRow
          label="Description"
          value={entry.description}
          copied={copiedKey === "description"}
          onCopy={() => copyText("description", entry.description)}
        />
        <FieldRow
          label="Category"
          value={entry.category}
          copied={copiedKey === "category"}
          onCopy={() => copyText("category", entry.category)}
        />
        <div className="py-2.5 flex items-start justify-between gap-4 group">
          <div className="grid grid-cols-1 sm:grid-cols-[148px_1fr] gap-1 sm:gap-4 flex-1 min-w-0">
            <dt className="text-xs font-medium text-slate-500 pt-0.5">URL</dt>
            <dd className="font-mono text-xs text-slate-800 break-all pt-0.5">
              {hasRealUrl ? (
                <a
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-700 hover:underline"
                >
                  <span>{entry.url}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <span className="text-amber-700">https:// (needs manual URL)</span>
              )}
            </dd>
          </div>
          <CopyFieldButton
            label="URL"
            copied={copiedKey === "url"}
            onClick={() => copyText("url", entry.url)}
          />
        </div>
        <FieldRow
          label="Tags / Features"
          value={entry.tags.join(", ")}
          copied={copiedKey === "tags"}
          onCopy={() => copyText("tags", entry.tags.join(", "))}
        />
        <FieldRow
          label="Cover Image Idea"
          value={entry.coverImageIdea}
          copied={copiedKey === "cover"}
          onCopy={() => copyText("cover", entry.coverImageIdea)}
        />
      </dl>
    </article>
  );
}

interface FieldRowProps {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}

function FieldRow({ label, value, copied, onCopy }: FieldRowProps) {
  return (
    <div className="py-2.5 flex items-start justify-between gap-4 group">
      <div className="grid grid-cols-1 sm:grid-cols-[148px_1fr] gap-1 sm:gap-4 flex-1 min-w-0">
        <dt className="text-xs font-medium text-slate-500 pt-0.5">{label}</dt>
        <dd className="text-sm text-slate-800 leading-relaxed">{value}</dd>
      </div>
      <CopyFieldButton label={label} copied={copied} onClick={onCopy} />
    </div>
  );
}

function CopyFieldButton({
  label,
  copied,
  onClick,
}: {
  label: string;
  copied: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Copy ${label}`}
      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors shrink-0 whitespace-nowrap"
    >
      {copied ? (
        <>
          <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3 h-3" aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}
