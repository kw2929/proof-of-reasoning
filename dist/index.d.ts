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
export declare class ProofOfReasoning {
    private config;
    constructor(config: ProofOfReasoningConfig);
    verify(params: VerifyParams): Promise<VerifyResult>;
}
//# sourceMappingURL=index.d.ts.map