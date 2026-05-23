"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateAgent = authenticateAgent;
async function authenticateAgent(config) {
    const body = new URLSearchParams({
        grant_type: "client_credentials",
        client_id: config.clientId,
        client_secret: config.clientSecret,
    });
    const res = await fetch(`${config.envUrl}/oauth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
    });
    if (!res.ok) {
        throw new Error("Agent not authorized");
    }
    const data = (await res.json());
    if (!data.access_token) {
        throw new Error("Agent not authorized");
    }
    return data.access_token;
}
//# sourceMappingURL=scalekit.js.map