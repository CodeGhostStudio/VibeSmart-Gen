import type { IncomingMessage, ServerResponse } from "node:http";
import { verifyAccessToken } from "../lib/auth.js";
import { FormatterHttpError, formatRawResourceNotes } from "../lib/formatter.js";

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(body: unknown): void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed. Use POST." });
    return;
  }

  if (!verifyAccessToken(req.headers.authorization)) {
    res.status(401).json({ error: "Session locked. Enter your passcode to continue." });
    return;
  }

  try {
    let body = req.body as { rawText?: unknown } | string | undefined;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body) as { rawText?: unknown };
      } catch {
        body = {};
      }
    }

    const entries = await formatRawResourceNotes(body?.rawText);
    res.status(200).json({ entries });
  } catch (error) {
    if (error instanceof FormatterHttpError) {
      res.status(error.status).json({ error: error.message });
      return;
    }

    console.error("Vercel /api/format error:", error);
    res.status(500).json({ error: "Unexpected error formatting entries." });
  }
}
