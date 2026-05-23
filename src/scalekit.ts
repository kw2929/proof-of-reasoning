export interface ScalekitConfig {
  clientId: string;
  clientSecret: string;
  envUrl: string;
}

export async function authenticateAgent(config: ScalekitConfig): Promise<string> {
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

  const data = (await res.json()) as { access_token: string };
  if (!data.access_token) {
    throw new Error("Agent not authorized");
  }

  return data.access_token;
}
