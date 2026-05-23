import Anthropic from "@anthropic-ai/sdk";
import type { Headline } from "./apify";

export interface TradeEvaluation {
  confidence: number;
  flags: string[];
  reasoning: string;
  verdict: "APPROVE" | "BLOCK";
}

export async function evaluateTrade(params: {
  action: string;
  ticker: string;
  amount: number;
  headlines: Headline[];
  anthropicKey: string;
}): Promise<TradeEvaluation> {
  const client = new Anthropic({ apiKey: params.anthropicKey });

  const newsContext =
    params.headlines.length > 0
      ? `Recent news:\n${params.headlines.map((h, i) => `${i + 1}. ${h.title}`).join("\n")}`
      : "No recent news available.";

  const userPrompt = `Trade proposal: ${params.action} $${params.amount.toLocaleString()} of ${params.ticker}

${newsContext}

Evaluate whether this trade is sound or a panic/desperate action.`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 512,
    system:
      'You are a financial reasoning agent. Evaluate whether this trade is sound or a panic/desperate action based on current market news. Return ONLY valid JSON: { "confidence": number 0-1, "flags": string[], "reasoning": string, "verdict": "APPROVE" | "BLOCK" }',
    messages: [{ role: "user", content: userPrompt }],
  });

  const raw =
    message.content[0].type === "text" ? message.content[0].text : "";
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Claude returned no valid JSON");

  const parsed = JSON.parse(jsonMatch[0]) as TradeEvaluation;
  parsed.verdict = parsed.confidence >= 0.65 ? "APPROVE" : "BLOCK";
  return parsed;
}
