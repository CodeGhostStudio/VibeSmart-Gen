export interface SamplePreset {
  id: string;
  label: string;
  rawText: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: "ai-stack",
    label: "AI & In-Browser Stack",
    rawText: `- @mlc-ai/web-llm - run llama and phi models right inside chrome with webgpu, no server needed
- @huggingface/transformers - transformers.js v3 for embeddings, classification, whisper in browser or node
- Vercel AI SDK - unified typescript toolkit for streaming ui and tool calling across providers
- motion.dev (framer motion successor) super smooth react animations, layout transitions`,
  },
  {
    id: "themes-prompts",
    label: "Themes, Prompts & Skills",
    rawText: `1. Linear-inspired minimalist monochrome light dashboard theme - crisp hairline borders, slate grays, high contrast tabular metrics
2. System prompt for Senior Security Code Reviewer: audits express routes, checks SQL parameterization, auth checks, outputs concise patch diffs
3. CLAUDE.md / AGENTS.md starter template - clean repo context markdown telling coding agents build commands, folder conventions, and test rules
4. Frontend Design Constitution skill - markdown skill file enforcing typography scale, zero-pill metadata, and 60-30-10 color balance`,
  },
  {
    id: "messy-slack",
    label: "Messy Slack Notes",
    rawText: `hey team check these out for our next sprint:
lucide-react (clean open source icon pack, tree-shakeable)
also need to save https://orm.drizzle.team drizzle orm - lightweight headless typescript sql orm with zero dependencies
and someone shared an internal prompt called "PRD to Architecture Spec" that turns messy founder voice notes into milestone tickets and database tables`,
  },
];
