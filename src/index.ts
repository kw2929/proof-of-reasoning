import { authenticateAgent } from "./scalekit";
import { scrapeMarketNews } from "./apify";
import { evaluateTrade } from "./reasoning";
import type { Headline } from "./apify";
import type { TradeEvaluation } from "./reasoning";

export type { Headline, TradeEvaluation };

export interface ProofOfReasoningConfig {
  apifyToken: string;
  anthropicKey: string;
  scalekitClientId?: string;
  scalekitClientSecret?: string;
  scalekitEnvUrl?: string;
}

export interface VerifyParams {
  action: string;
  ticker: string;
  amount: number;
  onStep?: (label: string, detail?: string) => void;
}

export interface VerifyResult {
  agentAuthorized: boolean;
  ticker: string;
  amount: number;
  action: string;
  headlines: Headline[];
  confidence: number;
  flags: string[];
  reasoning: string;
  verdict: "APPROVE" | "BLOCK";
  timestamp: string;
}

export class ProofOfReasoning {
  private config: ProofOfReasoningConfig;

  constructor(config: ProofOfReasoningConfig) {
    this.config = config;
  }

  async verify(params: VerifyParams): Promise<VerifyResult> {
    const { action, ticker, amount, onStep } = params;
    const step = (label: string, detail?: string) => onStep?.(label, detail);

    // Step 1: Scalekit agent authentication
    let agentAuthorized = false;
    const { scalekitClientId, scalekitClientSecret, scalekitEnvUrl } = this.config;

    if (scalekitClientId && scalekitClientSecret && scalekitEnvUrl) {
      step("[SCALEKIT] Authenticating agent...");
      await authenticateAgent({
        clientId: scalekitClientId,
        clientSecret: scalekitClientSecret,
        envUrl: scalekitEnvUrl,
      });
      agentAuthorized = true;
      step("[SCALEKIT] Agent authorized ✓");
    } else {
      step("[SCALEKIT] No credentials configured — skipping auth");
      agentAuthorized = false;
    }

    // Step 2: Apify news scrape
    step(`[APIFY] Scraping market data for ${ticker}...`);
    const headlines = await scrapeMarketNews(ticker, this.config.apifyToken);
    step(`[APIFY] Retrieved ${headlines.length} headlines ✓`);

    // Step 3: Claude reasoning evaluation
    step("[CLAUDE] Evaluating reasoning...");
    const evaluation = await evaluateTrade({
      action,
      ticker,
      amount,
      headlines,
      anthropicKey: this.config.anthropicKey,
    });
    step("[CLAUDE] Confidence:", String(evaluation.confidence.toFixed(2)));

    return {
      agentAuthorized,
      ticker,
      amount,
      action,
      headlines,
      confidence: evaluation.confidence,
      flags: evaluation.flags,
      reasoning: evaluation.reasoning,
      verdict: evaluation.verdict,
      timestamp: new Date().toISOString(),
    };
  }
}
