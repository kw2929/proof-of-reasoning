import * as dotenv from "dotenv";
import express, { Request, Response, NextFunction } from "express";
import { ProofOfReasoning } from "./src/index";

dotenv.config({ path: ".env.local" });

const app = express();
app.use(express.json());

// Your keys — users never see these
const sdk = new ProofOfReasoning({
  apifyToken:           process.env.APIFY_TOKEN!,
  anthropicKey:         process.env.ANTHROPIC_API_KEY!,
  scalekitClientId:     process.env.SCALEKIT_CLIENT_ID,
  scalekitClientSecret: process.env.SCALEKIT_CLIENT_SECRET,
  scalekitEnvUrl:       process.env.SCALEKIT_ENV_URL,
});

// Keys you issue to your users — add them to .env.local as VALID_API_KEYS=key1,key2,key3
const VALID_KEYS = new Set(
  (process.env.VALID_API_KEYS ?? "").split(",").map(k => k.trim()).filter(Boolean)
);

function requireApiKey(req: Request, res: Response, next: NextFunction): void {
  const key =
    (req.headers["x-api-key"] as string) ??
    req.headers.authorization?.replace("Bearer ", "");

  if (!key || !VALID_KEYS.has(key)) {
    res.status(401).json({ error: "Invalid or missing API key" });
    return;
  }
  next();
}

// POST /verify
// Body: { action: "BUY" | "SELL", ticker: string, amount: number }
app.post("/verify", requireApiKey, async (req: Request, res: Response) => {
  const { action, ticker, amount } = req.body;

  if (!action || !ticker || !amount) {
    res.status(400).json({ error: "action, ticker, and amount are required" });
    return;
  }
  if (!["BUY", "SELL"].includes(String(action).toUpperCase())) {
    res.status(400).json({ error: "action must be BUY or SELL" });
    return;
  }
  if (typeof amount !== "number" || amount <= 0) {
    res.status(400).json({ error: "amount must be a positive number" });
    return;
  }

  try {
    const result = await sdk.verify({
      action: String(action).toUpperCase(),
      ticker: String(ticker).toUpperCase(),
      amount,
    });
    res.json(result);
  } catch (err) {
    console.error("[/verify error]", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "proof-of-reasoning" });
});

const PORT = process.env.PORT ?? 3000;
app.listen(PORT, () => {
  console.log(`\n  proof-of-reasoning API running on http://localhost:${PORT}`);
  console.log(`  POST /verify  — evaluate a trade`);
  console.log(`  GET  /health  — health check\n`);
});
