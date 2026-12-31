import crypto from "node:crypto";

const DEFAULT_PIN_SALT = "vibesmart_pin_v1_salt_9f3a";
const DEFAULT_PIN_SCRYPT_HEX =
  "8ef5a7aec6a56f44663662fa42ea08e4c36618e77daa966b961168e752e66301";

const FALLBACK_SIGNING_KEY = crypto.randomBytes(32).toString("hex");
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const failedAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 6;
const LOCKOUT_WINDOW_MS = 30 * 1000;

function getSigningSecret(): string {
  const envSecret = process.env.AUTH_TOKEN_SECRET?.trim();
  return envSecret && envSecret.length > 0 ? envSecret : FALLBACK_SIGNING_KEY;
}

export function checkUnlockRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = failedAttempts.get(clientKey);
  if (!entry) return { allowed: true, retryAfterSec: 0 };

  if (now >= entry.resetAt) {
    failedAttempts.delete(clientKey);
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function recordUnlockFailure(clientKey: string): void {
  const now = Date.now();
  const entry = failedAttempts.get(clientKey);
  if (!entry || now >= entry.resetAt) {
    failedAttempts.set(clientKey, { count: 1, resetAt: now + LOCKOUT_WINDOW_MS });
  } else {
    entry.count += 1;
    entry.resetAt = now + LOCKOUT_WINDOW_MS;
  }
}

export function clearUnlockFailures(clientKey: string): void {
  failedAttempts.delete(clientKey);
}

export function verifyPasscode(candidateInput: unknown): boolean {
  if (typeof candidateInput !== "string") return false;
  const candidate = candidateInput.trim();
  if (!candidate || candidate.length > 64) return false;

  const configuredPasscode = process.env.VIBESMART_PASSCODE?.trim();
  if (configuredPasscode && configuredPasscode.length > 0) {
    const a = crypto.createHash("sha256").update(candidate).digest();
    const b = crypto.createHash("sha256").update(configuredPasscode).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const derived = crypto.scryptSync(candidate, DEFAULT_PIN_SALT, 32);
  const expected = Buffer.from(DEFAULT_PIN_SCRYPT_HEX, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function issueAccessToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(12).toString("hex"),
    }),
    "utf8"
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifyAccessToken(authHeader: unknown): boolean {
  if (typeof authHeader !== "string") return false;
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) return false;

  const token = authHeader.slice(prefix.length).trim();
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      exp?: unknown;
    };
    return typeof decoded.exp === "number" && decoded.exp > Date.now();
  } catch {
    return false;
  }
}
