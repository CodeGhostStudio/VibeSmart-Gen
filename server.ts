import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  checkUnlockRateLimit,
  clearUnlockFailures,
  issueAccessToken,
  recordUnlockFailure,
  verifyAccessToken,
  verifyPasscode,
} from "./lib/auth.js";
import { FormatterHttpError, formatRawResourceNotes } from "./lib/formatter.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.set("trust proxy", true);
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/auth/unlock", (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const rateCheck = checkUnlockRateLimit(clientIp);
    if (!rateCheck.allowed) {
      res.status(429).json({
        error: `Too many incorrect attempts. Try again in ${rateCheck.retryAfterSec}s.`,
      });
      return;
    }

    if (!verifyPasscode(req.body?.passcode)) {
      recordUnlockFailure(clientIp);
      res.status(401).json({ error: "Incorrect passcode. Please try again." });
      return;
    }

    clearUnlockFailures(clientIp);
    const token = issueAccessToken();
    res.json({ token });
  });

  app.post("/api/format", async (req, res) => {
    if (!verifyAccessToken(req.headers.authorization)) {
      res.status(401).json({ error: "Session locked. Enter your passcode to continue." });
      return;
    }

    try {
      const entries = await formatRawResourceNotes(req.body?.rawText);
      res.json({ entries });
    } catch (error) {
      if (error instanceof FormatterHttpError) {
        res.status(error.status).json({ error: error.message });
        return;
      }

      console.error("Error formatting VibeSmart entries:", error);
      res.status(502).json({ error: "Unexpected error formatting entries." });
    }
  });

  const distPath = path.resolve(__dirname, "dist");
  const isProd = process.env.NODE_ENV === "production" && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`VibeSmart Library Formatter running on http://localhost:${PORT}`);
  });
}

startServer();
