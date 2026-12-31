import { GoogleGenAI } from "@google/genai";

export const VALID_CATEGORIES = [
  "JS Libraries",
  "UI/UX Themes",
  "Prompts",
  "Markdowns",
  "Agent Skills",
  "AI Tools",
] as const;

export const SYSTEM_INSTRUCTION = `You are the VibeSmart Library Formatter Agent. Your sole job is to take messy, unstructured text, notes, or lists about developer tools, libraries, UI/UX themes, prompts, markdowns, or agent skills, and convert each distinct resource into a clean structured entry matching the exact fields of the VibeSmart "Add to Library" CMS form.

RULES & BEHAVIOR:
1. Parse Multiple Items: If the user provides text containing multiple tools or resources (e.g., bulleted list, Slack dump, raw links, paragraphs), separate each distinct resource into its own entry in the "entries" array. Ignore empty lines or purely conversational filler around the list.
2. Infer Missing Details:
   - title: Clean Tool/Library/Resource Name (without numbering or prefixes).
   - creator: Extract the organization, GitHub owner, or creator from the package name or context (e.g., @mlc-ai/web-llm -> MLC AI, @huggingface/transformers -> Hugging Face, Vercel AI SDK -> Vercel). If unknown, output "Community".
   - category: Map the resource to the closest VibeSmart category from this exact list: "JS Libraries", "UI/UX Themes", "Prompts", "Markdowns", "Agent Skills", or "AI Tools".
   - url: Provide the official GitHub repository, npm package page, or official documentation URL ONLY if you know it with high confidence or if it was provided in the input. If uncertain, output "https://" as a placeholder.
   - description: Polish the user's raw notes into a crisp, clear 1-2 sentence summary focused on what the tool does and its main developer benefit.
   - tags: Generate 3 to 5 concise feature tags (e.g., ["WebGPU", "In-Browser", "LLM", "Zero-Backend"]).
   - coverImageIdea: Briefly suggest a clean 1-line visual concept or keyword for the user to generate or screenshot for the cover image.`;

export interface FormattedEntryPayload {
  id: string;
  title: string;
  creator: string;
  description: string;
  category: (typeof VALID_CATEGORIES)[number];
  url: string;
  tags: string[];
  coverImageIdea: string;
}

export class FormatterHttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

async function formatWithRetry(ai: GoogleGenAI, rawText: string, maxRetries = 2) {
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: `Format the following unstructured developer resource notes into VibeSmart Library CMS entries:\n\n${rawText}`,
        system_instruction: SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              entries: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: {
                      type: "string",
                      description: "Clean tool, library, or resource name.",
                    },
                    creator: {
                      type: "string",
                      description:
                        "Creator, company, or GitHub organization. Use 'Community' if unknown.",
                    },
                    description: {
                      type: "string",
                      description:
                        "Polished 1-2 sentence summary focused on what it does and developer benefit.",
                    },
                    category: {
                      type: "string",
                      enum: [...VALID_CATEGORIES],
                      description: "Exact VibeSmart category.",
                    },
                    url: {
                      type: "string",
                      description:
                        "Direct official URL if high confidence, otherwise 'https://'.",
                    },
                    tags: {
                      type: "array",
                      items: { type: "string" },
                      description: "3 to 5 concise feature tags.",
                    },
                    coverImageIdea: {
                      type: "string",
                      description: "1-line visual concept for the cover image.",
                    },
                  },
                  required: [
                    "title",
                    "creator",
                    "description",
                    "category",
                    "url",
                    "tags",
                    "coverImageIdea",
                  ],
                },
              },
            },
            required: ["entries"],
          },
        },
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        throw new Error("The model returned an empty response.");
      }

      const parsed = JSON.parse(rawOutput) as { entries?: unknown[] };
      if (!Array.isArray(parsed.entries)) {
        throw new Error("Malformed response structure from model.");
      }

      return parsed.entries;
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const isTransient =
        errMsg.includes("429") ||
        errMsg.includes("503") ||
        errMsg.includes("UNAVAILABLE") ||
        errMsg.includes("DEADLINE_EXCEEDED");

      if (!isTransient || attempt === maxRetries) {
        throw err;
      }

      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError;
}

export async function formatRawResourceNotes(rawTextInput: unknown): Promise<FormattedEntryPayload[]> {
  const rawText = typeof rawTextInput === "string" ? rawTextInput.trim() : "";

  if (!rawText) {
    throw new FormatterHttpError(
      400,
      "Please paste some notes, links, or tool descriptions to format."
    );
  }

  if (rawText.length > 30000) {
    throw new FormatterHttpError(
      400,
      "Input exceeds 30,000 characters. Split large dumps into smaller batches."
    );
  }

  const ai = getAiClient();
  if (!ai) {
    throw new FormatterHttpError(
      500,
      "GEMINI_API_KEY is not configured. Check your key in the Settings > Secrets panel or environment variables."
    );
  }

  try {
    const rawEntries = await formatWithRetry(ai, rawText);

    return rawEntries.map((item, idx) => {
      const record = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const categoryCandidate = String(record.category ?? "AI Tools");
      const category = (VALID_CATEGORIES as readonly string[]).includes(categoryCandidate)
        ? (categoryCandidate as (typeof VALID_CATEGORIES)[number])
        : "AI Tools";

      const rawTags = Array.isArray(record.tags)
        ? record.tags
            .map((t) => String(t).trim())
            .filter(Boolean)
            .slice(0, 5)
        : [];

      const urlVal = String(record.url ?? "https://").trim();
      const safeUrl =
        urlVal.startsWith("http://") || urlVal.startsWith("https://") ? urlVal : "https://";

      return {
        id: `entry-${Date.now()}-${idx}`,
        title: String(record.title ?? "Untitled Resource").trim() || "Untitled Resource",
        creator: String(record.creator ?? "Community").trim() || "Community",
        description:
          String(record.description ?? "").trim() ||
          "Developer resource prepared for the VibeSmart library.",
        category,
        url: safeUrl,
        tags: rawTags.length > 0 ? rawTags : ["Developer Tool"],
        coverImageIdea:
          String(record.coverImageIdea ?? "").trim() ||
          "Clean minimal interface screenshot on soft neutral studio backdrop",
      };
    });
  } catch (error) {
    if (error instanceof FormatterHttpError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);

    if (
      message.includes("API_KEY_INVALID") ||
      message.includes("PERMISSION_DENIED") ||
      message.includes("403")
    ) {
      throw new FormatterHttpError(
        403,
        "Gemini API key was rejected. Verify your API key in the Settings > Secrets panel or environment variables."
      );
    }

    if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
      throw new FormatterHttpError(
        429,
        "Rate limit reached on the Gemini API. Wait a moment and try formatting again."
      );
    }

    throw new FormatterHttpError(502, `Failed to format entries: ${message}`);
  }
}
