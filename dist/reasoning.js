"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.evaluateTrade = evaluateTrade;
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
async function evaluateTrade(params) {
    const client = new sdk_1.default({ apiKey: params.anthropicKey });
    const newsContext = params.headlines.length > 0
        ? `Recent news:\n${params.headlines.map((h, i) => `${i + 1}. ${h.title}`).join("\n")}`
        : "No recent news available.";
    const userPrompt = `Trade proposal: ${params.action} $${params.amount.toLocaleString()} of ${params.ticker}

${newsContext}

Evaluate whether this trade is sound or a panic/desperate action.`;
    const message = await client.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 512,
        system: `You are a strict financial reasoning agent acting as a risk gatekeeper for an autonomous AI trading system.

Evaluate the proposed trade using the following criteria and penalise confidence accordingly:

1. NEWS SENTIMENT — Negative or mixed headlines should lower confidence significantly.
2. POSITION SIZE — Apply a size penalty to confidence:
   - Under $25,000: no penalty
   - $25,000–$99,999: subtract 0.05
   - $100,000–$249,999: subtract 0.10
   - $250,000–$499,999: subtract 0.15
   - $500,000 or more: subtract 0.25
3. PANIC/DESPERATION — If news suggests a sharp price drop or panic selling, lower confidence sharply.
4. DIRECTIONAL RISK — A BUY into bad news or SELL into good news is a red flag.

Return ONLY valid JSON: { "confidence": number 0-1, "flags": string[], "reasoning": string, "verdict": "APPROVE" | "BLOCK" }
Flags should be SCREAMING_SNAKE_CASE strings naming specific risks you observed.`,
        messages: [{ role: "user", content: userPrompt }],
    });
    const raw = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch)
        throw new Error("Claude returned no valid JSON");
    const parsed = JSON.parse(jsonMatch[0]);
    // Threshold raised to 0.80 — large or risky trades must clear a higher bar
    parsed.verdict = parsed.confidence >= 0.80 ? "APPROVE" : "BLOCK";
    return parsed;
}
//# sourceMappingURL=reasoning.js.map