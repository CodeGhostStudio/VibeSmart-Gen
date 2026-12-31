import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import type { LibraryEntry } from "../types";
import { formatAllEntriesMarkdown } from "../utils/formatMarkdown";

interface RawMarkdownViewProps {
  entries: LibraryEntry[];
}

export function RawMarkdownView({ entries }: RawMarkdownViewProps) {
  const [copied, setCopied] = useState(false);
  const markdown = formatAllEntriesMarkdown(entries);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vibesmart-library-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <div className="text-xs font-medium text-slate-600 tabular-nums">
          Ready-to-paste VibeSmart Markdown ({entries.length}{" "}
          {entries.length === 1 ? "entry" : "entries"})
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            Download .md
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Copied All
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy All Markdown
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="p-5 text-xs leading-relaxed font-mono text-slate-800 overflow-x-auto whitespace-pre-wrap break-words bg-white">
        {markdown}
      </pre>
    </div>
  );
}
