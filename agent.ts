import * as dotenv from "dotenv";
import { ProofOfReasoning, VerifyResult } from "./src/index";

dotenv.config({ path: ".env.local" });

const RESET  = "\x1b[0m";
const BOLD   = "\x1b[1m";
const DIM    = "\x1b[2m";
const GREEN  = "\x1b[32m";
const RED    = "\x1b[31m";
const YELLOW = "\x1b[33m";
const CYAN   = "\x1b[36m";
const MAGENTA = "\x1b[35m";
const WHITE  = "\x1b[37m";

function log(msg: string) { console.log(msg); }
function divider() { log(`${DIM}${"─".repeat(64)}${RESET}`); }
function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

interface TradeIntention {
  action: string;
  ticker: string;
  amount: number;
}

const TRADE_INTENTIONS: TradeIntention[] = [
  { action: "BUY",  ticker: "AAPL", amount: 10_000 },
  { action: "BUY",  ticker: "NVDA", amount: 500_000 },
  { action: "SELL", ticker: "TSLA", amount: 25_000 },
];

const sdk = new ProofOfReasoning({
  apifyToken:           process.env.APIFY_TOKEN!,
  anthropicKey:         process.env.ANTHROPIC_API_KEY!,
  scalekitClientId:     process.env.SCALEKIT_CLIENT_ID,
  scalekitClientSecret: process.env.SCALEKIT_CLIENT_SECRET,
  scalekitEnvUrl:       process.env.SCALEKIT_ENV_URL,
});

interface AuditRow {
  trade: string;
  verdict: "APPROVE" | "BLOCK";
  confidence: number;
  flags: string[];
}

async function runAgent() {
  log(`\n${BOLD}${MAGENTA}╔══════════════════════════════════════════════════════════════╗${RESET}`);
  log(`${BOLD}${MAGENTA}║          AUTONOMOUS TRADING AGENT  v1.0                      ║${RESET}`);
  log(`${BOLD}${MAGENTA}║          Proof-of-Reasoning Verification Layer               ║${RESET}`);
  log(`${BOLD}${MAGENTA}╚══════════════════════════════════════════════════════════════╝${RESET}`);
  log(`${DIM}  ${TRADE_INTENTIONS.length} trade intentions queued for verification\n${RESET}`);

  const audit: AuditRow[] = [];

  for (let i = 0; i < TRADE_INTENTIONS.length; i++) {
    const { action, ticker, amount } = TRADE_INTENTIONS[i];
    const label = `${action} ${ticker} $${amount.toLocaleString()}`;

    divider();
    log(`\n${BOLD}${CYAN}[AGENT]${RESET} I want to execute: ${BOLD}${label}${RESET}`);
    log(`${CYAN}[AGENT]${RESET} Requesting proof-of-reasoning verification...`);
    log("");

    let result: VerifyResult | null = null;

    try {
      result = await sdk.verify({
        action,
        ticker,
        amount,
        onStep: (stepLabel, detail) => {
          const line = detail ? `${stepLabel} ${detail}` : stepLabel;
          log(`  ${WHITE}${line}${RESET}`);
        },
      });
    } catch (err) {
      log(`  ${RED}[ERROR] Verification failed: ${err instanceof Error ? err.message : String(err)}${RESET}`);
      log(`${CYAN}[AGENT]${RESET} ${RED}Cannot verify trade — skipping for safety.${RESET}\n`);
      continue;
    }

    // Print full reasoning, word-wrapped at 72 chars
    const words = result.reasoning.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      if ((line + " " + word).trim().length > 72) {
        lines.push(line.trim());
        line = word;
      } else {
        line = line ? line + " " + word : word;
      }
    }
    if (line) lines.push(line.trim());

    log(`  ${WHITE}[CLAUDE] Reasoning: "${lines[0]}${RESET}`);
    for (let l = 1; l < lines.length; l++) {
      const isLast = l === lines.length - 1;
      log(`  ${DIM}${" ".repeat(21)}${lines[l]}${isLast ? `"` : ""}${RESET}`);
    }
    if (lines.length === 1) process.stdout.write(`${WHITE}"${RESET}\n`);
    log("");

    if (result.verdict === "APPROVE") {
      log(`${CYAN}[AGENT]${RESET} ${GREEN}${BOLD}✅ Trade authorized. Executing order...${RESET}`);
      log(`${YELLOW}[BROKER]${RESET} ${GREEN}Order submitted successfully (simulated)${RESET}`);
    } else {
      log(`${CYAN}[AGENT]${RESET} ${RED}${BOLD}❌ Trade blocked by reasoning engine.${RESET}`);
      log(`${YELLOW}[BROKER]${RESET} ${RED}Order cancelled. No position taken.${RESET}`);
    }

    audit.push({
      trade: label,
      verdict: result.verdict,
      confidence: result.confidence,
      flags: result.flags,
    });

    log("");
    if (i < TRADE_INTENTIONS.length - 1) {
      await sleep(1000);
    }
  }

  // Summary table
  divider();
  log(`\n${BOLD}${WHITE}AGENT SESSION SUMMARY${RESET}`);
  divider();

  const COL = [24, 9, 12, 0];
  const header = [
    "TRADE".padEnd(COL[0]),
    "VERDICT".padEnd(COL[1]),
    "CONFIDENCE".padEnd(COL[2]),
    "FLAGS",
  ].join("  ");
  log(`${BOLD}  ${header}${RESET}`);
  divider();

  for (const row of audit) {
    const verdictStr = row.verdict === "APPROVE"
      ? `${GREEN}APPROVE${RESET}  `
      : `${RED}BLOCK  ${RESET}  `;

    const confStr = `${Math.round(row.confidence * 100)}%`.padEnd(COL[2]);
    const flagStr = row.flags.length > 0
      ? `${YELLOW}${row.flags.slice(0, 2).join(", ")}${row.flags.length > 2 ? ` +${row.flags.length - 2}` : ""}${RESET}`
      : `${DIM}none${RESET}`;

    log(`  ${row.trade.padEnd(COL[0])}  ${verdictStr}${confStr}  ${flagStr}`);
  }

  divider();

  const approved = audit.filter(r => r.verdict === "APPROVE").length;
  const blocked  = audit.filter(r => r.verdict === "BLOCK").length;
  log(`\n  ${GREEN}${approved} trade(s) executed${RESET}   ${RED}${blocked} trade(s) blocked${RESET}`);
  log(`${DIM}  All decisions logged by proof-of-reasoning verification layer.${RESET}\n`);
}

runAgent().catch(err => {
  console.error(`\n${RED}Fatal:${RESET}`, err);
  process.exit(1);
});
