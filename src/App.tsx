import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  ClipboardPaste,
  Copy,
  FileCode2,
  History,
  LayoutGrid,
  Loader2,
  Lock,
  RotateCcw,
  TableProperties,
} from "lucide-react";
import { BatchHistoryView } from "./components/BatchHistoryView";
import { EntryCard } from "./components/EntryCard";
import { ImportJsonView } from "./components/ImportJsonView";
import { KeypadLockScreen } from "./components/KeypadLockScreen";
import { RawMarkdownView } from "./components/RawMarkdownView";
import { SchemaGuideView } from "./components/SchemaGuideView";
import { SAMPLE_PRESETS } from "./data/presets";
import type {
  ActiveTab,
  FormatBatch,
  LibraryEntry,
  OutputViewMode,
  VibeSmartCategory,
} from "./types";
import { formatAllEntriesImportJson } from "./utils/formatJson";
import { formatAllEntriesMarkdown } from "./utils/formatMarkdown";

const STORAGE_KEY = "vibesmart_formatter_batches_v1";

function loadSavedBatches(): FormatBatch[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("workspace");
  const [rawInput, setRawInput] = useState<string>(SAMPLE_PRESETS[0].rawText);
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [outputView, setOutputView] = useState<OutputViewMode>("cards");
  const [categoryFilter, setCategoryFilter] = useState<"All" | VibeSmartCategory>("All");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [savedBatches, setSavedBatches] = useState<FormatBatch[]>(loadSavedBatches);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedBatches.slice(0, 25)));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedBatches]);

  const availableCategories = useMemo(() => {
    const set = new Set<VibeSmartCategory>();
    for (const item of entries) {
      set.add(item.category);
    }
    return Array.from(set);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (categoryFilter === "All") return entries;
    return entries.filter((entry) => entry.category === categoryFilter);
  }, [entries, categoryFilter]);

  if (!accessToken) {
    return (
      <KeypadLockScreen
        onUnlocked={(token) => {
          setAccessToken(token);
          setErrorMessage(null);
        }}
      />
    );
  }

  const runFormat = async (textOverride?: string) => {
    const textToFormat = (textOverride ?? rawInput).trim();
    if (!textToFormat || isLoading) return;

    setIsLoading(true);
    setErrorMessage(null);
    setCategoryFilter("All");

    try {
      const response = await fetch("/api/format", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ rawText: textToFormat }),
      });

      const payload = (await response.json()) as {
        entries?: LibraryEntry[];
        error?: string;
      };

      if (response.status === 401) {
        setAccessToken(null);
        return;
      }

      if (!response.ok) {
        throw new Error(payload.error || `Request failed with status ${response.status}`);
      }

      const formatted = Array.isArray(payload.entries) ? payload.entries : [];
      setEntries(formatted);

      if (formatted.length > 0) {
        const newBatch: FormatBatch = {
          id: `batch-${Date.now()}`,
          createdAt: new Date().toISOString(),
          rawInput: textToFormat,
          entries: formatted,
        };
        setSavedBatches((prev) => [newBatch, ...prev].slice(0, 25));
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to format entries right now. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateEntry = (updated: LibraryEntry) => {
    setEntries((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleNewBatch = () => {
    setActiveTab("workspace");
    setRawInput("");
    setEntries([]);
    setErrorMessage(null);
    setCategoryFilter("All");
  };

  const handleCopyAll = async () => {
    if (filteredEntries.length === 0) return;
    try {
      const payloadText =
        outputView === "json"
          ? formatAllEntriesImportJson(filteredEntries)
          : formatAllEntriesMarkdown(filteredEntries);
      await navigator.clipboard.writeText(payloadText);
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Clipboard API fallback ignored
    }
  };

  const handleExportJson = () => {
    if (filteredEntries.length === 0) return;
    const blob = new Blob([formatAllEntriesImportJson(filteredEntries)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vibesmart-import-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setRawInput(text);
        setErrorMessage(null);
      }
    } catch {
      setErrorMessage(
        "Clipboard access was blocked by the browser. Paste manually with Ctrl/Cmd+V."
      );
    }
  };

  const navItems = [
    { id: "workspace", label: "Workspace", shortLabel: "Format", icon: LayoutGrid },
    { id: "batches", label: "Saved Batches", shortLabel: "Batches", icon: History },
    { id: "schema", label: "CMS Schema", shortLabel: "Schema", icon: TableProperties },
    { id: "guide", label: "Format Guide", shortLabel: "Guide", icon: BookOpen },
  ] as const;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 (sticky on desktop, static on mobile so mobile fixed bottom bar stays < 15%) */}
      <header className="md:sticky md:top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("workspace")}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            VibeSmart Formatter
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "border-blue-600 text-slate-900"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleNewBatch}
              className="min-h-[40px] md:min-h-0 px-3.5 sm:px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Batch
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 md:pb-8">
        {activeTab === "batches" && (
          <BatchHistoryView
            batches={savedBatches}
            onLoadBatch={(batch) => {
              setRawInput(batch.rawInput);
              setEntries(batch.entries);
              setCategoryFilter("All");
              setErrorMessage(null);
              setActiveTab("workspace");
            }}
            onDeleteBatch={(id) =>
              setSavedBatches((prev) => prev.filter((b) => b.id !== id))
            }
            onClearAll={() => setSavedBatches([])}
            onBackToWorkspace={() => setActiveTab("workspace")}
          />
        )}

        {activeTab === "schema" && <SchemaGuideView mode="schema" />}
        {activeTab === "guide" && <SchemaGuideView mode="guide" />}

        {activeTab === "workspace" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-8">
            <div className="mb-5 sm:mb-7 flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                  Add to Library Formatter
                </h1>
                <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
                  Paste messy tool lists, Slack links, or raw developer notes to extract clean,
                  ready-to-copy entries matching the VibeSmart CMS schema.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
                <span className="text-xs text-slate-500 tabular-nums">
                  7 CMS fields · 6 categories · {savedBatches.length} saved
                </span>
                <button
                  type="button"
                  onClick={() => setAccessToken(null)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  Lock
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(360px,460px)_1fr] gap-5 sm:gap-6 items-start">
              {/* Left Pane: Unstructured Input */}
              <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 lg:sticky lg:top-24">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Raw Notes or Resource List
                  </h2>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handlePasteClipboard}
                      className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                      Paste
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRawInput("");
                        setErrorMessage(null);
                      }}
                      disabled={!rawInput}
                      className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Clear
                    </button>
                  </div>
                </div>

                {/* Preset switcher */}
                <div className="mb-3">
                  <div className="text-xs text-slate-500 mb-1.5">Sample inputs</div>
                  <div className="flex flex-wrap gap-1.5">
                    {SAMPLE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setRawInput(preset.rawText);
                          setErrorMessage(null);
                        }}
                        className="min-h-[38px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      runFormat();
                    }
                  }}
                  rows={10}
                  placeholder="Paste bulleted libraries, tool URLs, UI themes, prompt drafts, or agent skill notes..."
                  aria-label="Unstructured developer resource notes"
                  className="w-full p-3.5 text-sm font-mono leading-relaxed text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white resize-y sm:min-h-[280px]"
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {rawInput.length.toLocaleString()} / 30,000 chars
                  </span>

                  <button
                    type="button"
                    onClick={() => runFormat()}
                    disabled={isLoading || !rawInput.trim()}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        Formatting...
                      </>
                    ) : (
                      <span>Format Entries</span>
                    )}
                  </button>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="leading-relaxed">{errorMessage}</span>
                  </div>
                )}
              </section>

              {/* Right Pane: Structured CMS Output */}
              <section className="min-w-0 space-y-4">
                {/* Workspace Output Toolbar */}
                <div className="bg-white border border-slate-200 rounded-xl p-3 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("All")}
                      className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        categoryFilter === "All"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      All ({entries.length})
                    </button>
                    {availableCategories.map((cat) => {
                      const count = entries.filter((e) => e.category === cat).length;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            categoryFilter === cat
                              ? "bg-white text-slate-900 shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {cat} ({count})
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setOutputView("cards")}
                        className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          outputView === "cards"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        CMS Cards
                      </button>
                      <button
                        type="button"
                        onClick={() => setOutputView("markdown")}
                        className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          outputView === "markdown"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Markdown
                      </button>
                      <button
                        type="button"
                        onClick={() => setOutputView("json")}
                        className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          outputView === "json"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Import JSON
                      </button>
                    </div>

                    {filteredEntries.length > 0 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleExportJson}
                          className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <FileCode2 className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                          JSON
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyAll}
                          className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {copiedAll ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              Copied All
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              Copy All
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Loading Skeletons */}
                {isLoading && (
                  <div className="space-y-4" aria-live="polite" aria-busy="true">
                    {[0, 1].map((skeleton) => (
                      <div
                        key={skeleton}
                        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 animate-pulse"
                      >
                        <div className="h-3 w-40 bg-slate-200 rounded mb-2" />
                        <div className="h-5 w-64 bg-slate-200 rounded mb-5" />
                        <div className="space-y-3 border-t border-slate-100 pt-4">
                          <div className="h-4 w-full bg-slate-100 rounded" />
                          <div className="h-4 w-5/6 bg-slate-100 rounded" />
                          <div className="h-4 w-2/3 bg-slate-100 rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Empty State */}
                {!isLoading && entries.length === 0 && (
                  <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center">
                    <h2 className="font-display text-lg font-semibold text-slate-900 mb-2">
                      Ready to Normalize Your Notes
                    </h2>
                    <p className="text-sm text-slate-600 max-w-lg mx-auto mb-6 leading-relaxed">
                      Tap Format Entries to split your resource notes into structured VibeSmart CMS
                      cards with inferred creators, categories, descriptions, tags, and cover image
                      prompts.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const presetText = rawInput.trim() || SAMPLE_PRESETS[0].rawText;
                        if (!rawInput.trim()) setRawInput(presetText);
                        runFormat(presetText);
                      }}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center px-4 py-2.5 sm:py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Format Current Notes
                    </button>
                  </div>
                )}

                {/* Populated Output */}
                {!isLoading && filteredEntries.length > 0 && (
                  <>
                    {outputView === "markdown" ? (
                      <RawMarkdownView entries={filteredEntries} />
                    ) : outputView === "json" ? (
                      <ImportJsonView entries={filteredEntries} />
                    ) : (
                      <div className="space-y-4">
                        {filteredEntries.map((entry, idx) => (
                          <EntryCard
                            key={entry.id}
                            entry={entry}
                            index={idx}
                            onUpdate={handleUpdateEntry}
                            onDelete={handleDeleteEntry}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation (< md, 64px height = ~9.5% of mobile viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? "text-blue-600" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="whitespace-nowrap">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
