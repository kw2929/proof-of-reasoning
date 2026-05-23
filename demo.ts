import * as dotenv from "dotenv";
import { ProofOfReasoning, VerifyResult } from "./src/index";

dotenv.config({ path: ".env.local" });

const agent = new ProofOfReasoning({
  apifyToken: process.env.APIFY_TOKEN!,
  anthropicKey: process.env.ANTHROPIC_API_KEY!,
  scalekitClientId: process.env.SCALEKIT_CLIENT_ID,
  scalekitClientSecret: process.env.SCALEKIT_CLIENT_SECRET,
  scalekitEnvUrl: process.env.SCALEKIT_ENV_URL,
});

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const CYAN = "\x1b[36m";
const WHITE = "\x1b[37m";

function log(msg: string) {
  console.log(msg);
}

function divider() {
  log(`${DIM}${"─".repeat(60)}${RESET}`);
}

async function runScenario(
  label: string,
  action: string,
  ticker: string,
  amount: number
): Promise<VerifyResult> {
  log(`\n${BOLD}${CYAN}◆ ${label}${RESET}`);
  log(`${DIM}  ${action} $${amount.toLocaleString()} of ${ticker}${RESET}`);
  divider();

  const result = await agent.verify({
    action,
    ticker,
    amount,
    onStep: (stepLabel, detail) => {
      const line = detail ? `${stepLabel} ${detail}` : stepLabel;
      log(`  ${WHITE}${line}${RESET}`);
    },
  });

  const verdictColor = result.verdict === "APPROVE" ? GREEN : RED;
  const verdictIcon = result.verdict === "APPROVE" ? "✅" : "❌";

  log(`  ${YELLOW}[VERDICT]${RESET} ${verdictIcon} ${verdictColor}${BOLD}${result.verdict}${RESET}`);
  log(`  ${YELLOW}[AUDIT]${RESET}   Logged to audit trail`);

  if (result.flags.length > 0) {
    log(`  ${YELLOW}[FLAGS]${RESET}   ${result.flags.join(", ")}`);
  }

  return result;
}

async function main() {
  log(`\n${BOLD}${WHITE}PROOF-OF-REASONING — Terminal Demo${RESET}`);
  log(`${DIM}AI Trade Evaluation Engine${RESET}`);

  const auditLog: VerifyResult[] = [];

  try {
    const r1 = await runScenario("Scenario 1", "BUY", "AAPL", 10_000);
    auditLog.push(r1);
  } catch (err) {
    log(`  ${RED}ERROR: ${err instanceof Error ? err.message : String(err)}${RESET}`);
  }

  try {
    const r2 = await runScenario("Scenario 2", "BUY", "NVDA", 50_000);
    auditLog.push(r2);
  } catch (err) {
    log(`  ${RED}ERROR: ${err instanceof Error ? err.message : String(err)}${RESET}`);
  }

  // Final audit table
  log(`\n${BOLD}${WHITE}AUDIT TRAIL${RESET}`);
  divider();

  const colW = [8, 6, 12, 12, 8];
  const headers = ["TIME", "TICKER", "ACTION", "AMOUNT", "VERDICT"];
  const headerRow = headers
    .map((h, i) => h.padEnd(colW[i]))
    .join("  ");
  log(`${BOLD}  ${headerRow}${RESET}`);
  divider();

  for (const entry of auditLog) {
    const time = new Date(entry.timestamp).toLocaleTimeString();
    const verdict = entry.verdict === "APPROVE"
      ? `${GREEN}APPROVE${RESET}`
      : `${RED}BLOCK  ${RESET}`;

    const cols = [
      time.padEnd(colW[0]),
      entry.ticker.padEnd(colW[1]),
      entry.action.padEnd(colW[2]),
      `$${entry.amount.toLocaleString()}`.padEnd(colW[3]),
    ];
    log(`  ${cols.join("  ")}  ${verdict}  (${Math.round(entry.confidence * 100)}%)`);
  }

  divider();
  log(`${DIM}  ${auditLog.length} decision(s) recorded this session${RESET}\n`);
}

main().catch((err) => {
  console.error(`\n${RED}Fatal error:${RESET}`, err);
  process.exit(1);
});
