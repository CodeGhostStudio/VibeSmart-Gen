import { ArrowUpRight, Trash2 } from "lucide-react";
import type { FormatBatch } from "../types";

interface BatchHistoryViewProps {
  batches: FormatBatch[];
  onLoadBatch: (batch: FormatBatch) => void;
  onDeleteBatch: (id: string) => void;
  onClearAll: () => void;
  onBackToWorkspace: () => void;
}

export function BatchHistoryView({
  batches,
  onLoadBatch,
  onDeleteBatch,
  onClearAll,
  onBackToWorkspace,
}: BatchHistoryViewProps) {
  if (batches.length === 0) {
    return (
      <section className="max-w-4xl mx-auto py-10 px-4 sm:px-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-slate-900 mb-2">
            No Saved Formatting Batches Yet
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
            Each time you format unstructured notes in the workspace, the batch is saved locally
            so you can revisit, edit, or re-copy entries anytime.
          </p>
          <button
            type="button"
            onClick={onBackToWorkspace}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Go to Workspace
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto py-6 sm:py-8 px-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 tracking-tight">
            Saved Formatting Batches
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Locally stored batches from recent formatting runs. Tap any batch to restore it into
            the workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={onClearAll}
          className="min-h-[40px] sm:min-h-0 px-3.5 py-2 text-xs font-medium text-red-700 bg-white hover:bg-red-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Clear History
        </button>
      </div>

      {/* Mobile card list */}
      <div className="sm:hidden space-y-3">
        {batches.map((batch) => {
          const dateLabel = new Date(batch.createdAt).toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          });
          const titlesSummary = batch.entries.map((e) => e.title).join(", ");

          return (
            <div
              key={batch.id}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
                <span>{dateLabel}</span>
                <span>{batch.entries.length} entries</span>
              </div>
              <p className="text-sm text-slate-900 font-medium line-clamp-2">
                {titlesSummary || batch.rawInput.slice(0, 80)}
              </p>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onLoadBatch(batch)}
                  className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  Restore Batch
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteBatch(batch.id)}
                  aria-label="Delete saved batch"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Resource Preview</th>
              <th className="py-3 px-4 text-right">Entries</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {batches.map((batch) => {
              const dateLabel = new Date(batch.createdAt).toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });
              const titlesSummary = batch.entries.map((e) => e.title).join(", ");

              return (
                <tr key={batch.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {dateLabel}
                  </td>
                  <td className="py-3 px-4 text-slate-800 max-w-md truncate">
                    {titlesSummary || batch.rawInput.slice(0, 80)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {batch.entries.length}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLoadBatch(batch)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Restore
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBatch(batch.id)}
                        aria-label="Delete saved batch"
                        className="inline-flex items-center justify-center w-7 h-7 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
