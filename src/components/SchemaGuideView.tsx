import { VIBESMART_CATEGORIES } from "../types";

const CMS_FIELDS = [
  {
    field: "Title",
    rule: "Clean Tool / Library / Resource Name stripped of numbering or list bullets.",
    example: "WebLLM",
  },
  {
    field: "Creator / Source",
    rule: "Extracted from package scope, GitHub org, or context (e.g., @mlc-ai/web-llm becomes MLC AI). Defaults to Community if unknown.",
    example: "MLC AI",
  },
  {
    field: "Description",
    rule: "Polished 1–2 sentence summary focused on what the resource does and its main developer benefit.",
    example:
      "Runs large language models directly inside the browser using WebGPU with zero backend infrastructure required.",
  },
  {
    field: "Category",
    rule: "Mapped strictly to one of the six VibeSmart Library taxonomy categories.",
    example: "JS Libraries",
  },
  {
    field: "URL",
    rule: "Official GitHub repo, npm package, or documentation URL when high confidence; otherwise https:// as a safe placeholder.",
    example: "https://github.com/mlc-ai/web-llm",
  },
  {
    field: "Tags / Features",
    rule: "3 to 5 concise, comma-separated feature keywords.",
    example: "WebGPU, In-Browser, LLM, Zero-Backend",
  },
  {
    field: "Cover Image Idea",
    rule: "One-line visual concept or screenshot direction for generating or capturing the library card cover.",
    example: "Minimal dark terminal UI running local LLM inference inside a browser tab",
  },
];

const CATEGORY_NOTES: Record<string, string> = {
  "JS Libraries": "npm packages, TypeScript SDKs, UI component kits, and client/server runtimes.",
  "UI/UX Themes": "Design systems, Tailwind color tokens, layout themes, and typography templates.",
  Prompts: "System instructions, structured workflows, and reusable LLM prompt templates.",
  Markdowns: "AGENTS.md, CLAUDE.md, README blueprints, and structured repository docs.",
  "Agent Skills": "Modular SKILL.md instruction packages and domain-specific tool guidelines.",
  "AI Tools": "Hosted developer platforms, CLI assistants, model hubs, and evaluation apps.",
};

export function SchemaGuideView({ mode }: { mode: "schema" | "guide" }) {
  if (mode === "schema") {
    return (
      <section className="max-w-5xl mx-auto py-6 sm:py-8 px-4 sm:px-6 space-y-6 sm:space-y-8">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 tracking-tight">
            VibeSmart Add to Library CMS Schema
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Every formatted entry maps directly to these seven CMS fields and six official library
            categories.
          </p>
        </div>

        {/* Mobile field cards */}
        <div className="sm:hidden space-y-3">
          {CMS_FIELDS.map((row) => (
            <div
              key={row.field}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5"
            >
              <div className="font-display text-sm font-semibold text-slate-900">{row.field}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{row.rule}</p>
              <div className="pt-1 font-mono text-xs text-slate-800 break-words">
                {row.example}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop table */}
        <div className="hidden sm:block bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4 w-44">CMS Field</th>
                <th className="py-3 px-4">Normalization Rule</th>
                <th className="py-3 px-4 w-72">Example Output</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {CMS_FIELDS.map((row) => (
                <tr key={row.field}>
                  <td className="py-3.5 px-4 font-medium text-slate-900 align-top whitespace-nowrap">
                    {row.field}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 align-top leading-relaxed">
                    {row.rule}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-700 align-top leading-relaxed">
                    {row.example}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
            Official VibeSmart Categories
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
            {VIBESMART_CATEGORIES.map((category) => (
              <div
                key={category}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
              >
                <h3 className="font-display text-sm font-semibold text-slate-900 mb-1.5">
                  {category}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {CATEGORY_NOTES[category]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-4xl mx-auto py-6 sm:py-8 px-4 sm:px-6 space-y-6 sm:space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900 tracking-tight">
          Formatting & Inference Guide
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          How the VibeSmart Library Formatter processes unstructured notes into copy-ready CMS
          blocks.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        <div className="p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-2">
            01. Multi-Item Detection
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Paste bulleted lists, Slack messages, numbered bookmarks, or raw paragraphs containing
            multiple libraries or prompts. Each distinct resource is split into its own numbered
            CMS entry block without losing context.
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-2">
            02. High-Confidence URL Policy
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            When you include a link or reference a well-known repository (such as Vercel AI SDK or
            Transformers.js), the formatter populates the direct official repository or package URL.
            When a link cannot be verified with high confidence, it outputs{" "}
            <span className="font-mono text-xs text-slate-900">https://</span> as a clean
            placeholder instead of guessing.
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-2">
            03. Exact CMS Markdown Structure
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            Switch to the Exact Markdown view or click Copy Entry on any card to copy the exact
            delimiter and bullet layout expected by your workflow:
          </p>
          <pre className="p-4 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800 overflow-x-auto leading-relaxed">
{`---
### [Number]. [Title]
* **Title:** [Clean Tool/Library Name]
* **Creator / Source:** [Creator, Company, or GitHub Org]
* **Description:** [Polished 1–2 sentence description]
* **Category:** [Category Name]
* **URL:** [Direct URL or https://]
* **Tags / Features:** [Tag 1, Tag 2, Tag 3, Tag 4]
* **Cover Image Idea:** [1-line visual prompt/idea for the cover]
---`}
          </pre>
        </div>
      </div>
    </section>
  );
}
