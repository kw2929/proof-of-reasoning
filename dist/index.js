"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProofOfReasoning = void 0;
const scalekit_1 = require("./scalekit");
const apify_1 = require("./apify");
const reasoning_1 = require("./reasoning");
class ProofOfReasoning {
    constructor(config) {
        this.config = config;
    }
    async verify(params) {
        const { action, ticker, amount, onStep } = params;
        const step = (label, detail) => onStep?.(label, detail);
        // Step 1: Scalekit agent authentication
        let agentAuthorized = false;
        const { scalekitClientId, scalekitClientSecret, scalekitEnvUrl } = this.config;
        if (scalekitClientId && scalekitClientSecret && scalekitEnvUrl) {
            step("[SCALEKIT] Authenticating agent...");
            await (0, scalekit_1.authenticateAgent)({
                clientId: scalekitClientId,
                clientSecret: scalekitClientSecret,
                envUrl: scalekitEnvUrl,
            });
            agentAuthorized = true;
            step("[SCALEKIT] Agent authorized ✓");
        }
        else {
            step("[SCALEKIT] No credentials configured — skipping auth");
            agentAuthorized = false;
        }
        // Step 2: Apify news scrape
        step(`[APIFY] Scraping market data for ${ticker}...`);
        const headlines = await (0, apify_1.scrapeMarketNews)(ticker, this.config.apifyToken);
        step(`[APIFY] Retrieved ${headlines.length} headlines ✓`);
        // Step 3: Claude reasoning evaluation
        step("[CLAUDE] Evaluating reasoning...");
        const evaluation = await (0, reasoning_1.evaluateTrade)({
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
exports.ProofOfReasoning = ProofOfReasoning;
//# sourceMappingURL=index.js.map