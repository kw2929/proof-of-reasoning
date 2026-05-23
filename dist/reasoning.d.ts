import type { Headline } from "./apify";
export interface TradeEvaluation {
    confidence: number;
    flags: string[];
    reasoning: string;
    verdict: "APPROVE" | "BLOCK";
}
export declare function evaluateTrade(params: {
    action: string;
    ticker: string;
    amount: number;
    headlines: Headline[];
    anthropicKey: string;
}): Promise<TradeEvaluation>;
//# sourceMappingURL=reasoning.d.ts.map