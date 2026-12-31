import type { IncomingMessage, ServerResponse } from "node:http";
import {
  checkUnlockRateLimit,
  clearUnlockFailures,
  issueAccessToken,
  recordUnlockFailure,
  verifyPasscode,
} from "../../lib/auth.js";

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

  const forwarded = req.headers["x-forwarded-for"];
  const clientIp =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    "unknown";

  const rateCheck = checkUnlockRateLimit(clientIp);
  if (!rateCheck.allowed) {
    res.status(429).json({
      error: `Too many incorrect attempts. Try again in ${rateCheck.retryAfterSec}s.`,
    });
    return;
  }

  let body = req.body as { passcode?: unknown } | string | undefined;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body) as { passcode?: unknown };
    } catch {
      body = {};
    }
  }

  if (!verifyPasscode(body?.passcode)) {
    recordUnlockFailure(clientIp);
    res.status(401).json({ error: "Incorrect passcode. Please try again." });
    return;
  }

  clearUnlockFailures(clientIp);
  const token = issueAccessToken();
  res.status(200).json({ token });
}
