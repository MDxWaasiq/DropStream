export type KeySource = "byok" | "server" | "none";
export type Provider = "gemini" | "groq";
export type ResolvedKey = { key: string | undefined; source: KeySource };

export function resolveKey(headers: Headers, provider: Provider): ResolvedKey {
  const supplied = headers.get("x-" + provider + "-api-key")?.trim();
  if (supplied) return { key: supplied, source: "byok" };
  const configured = (provider === "gemini" ? process.env.GEMINI_API_KEY : process.env.GROQ_API_KEY)?.trim();
  return configured ? { key: configured, source: "server" } : { key: undefined, source: "none" };
}
