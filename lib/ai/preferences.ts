export type ChatProvider = "gemini" | "groq";
export type KeyScope = "local" | "session";
export type AiPreferences = { provider: ChatProvider; scope: KeyScope; gemini: string; groq: string };

const preferencesKey = "dropstream-ai-preferences";
const keyName = (provider: ChatProvider) => "dropstream-" + provider + "-key";

export function readAiPreferences(): AiPreferences {
  const scope = localStorage.getItem(preferencesKey + "-scope") === "local" ? "local" : "session";
  const provider = localStorage.getItem(preferencesKey + "-provider") === "groq" ? "groq" : "gemini";
  const storage = scope === "local" ? localStorage : sessionStorage;
  return { provider, scope, gemini: storage.getItem(keyName("gemini")) ?? "", groq: storage.getItem(keyName("groq")) ?? "" };
}

export function saveAiPreferences(prefs: AiPreferences) {
  for (const provider of ["gemini", "groq"] as const) {
    localStorage.removeItem(keyName(provider));
    sessionStorage.removeItem(keyName(provider));
    const key = prefs[provider].trim();
    if (key) (prefs.scope === "local" ? localStorage : sessionStorage).setItem(keyName(provider), key);
  }
  localStorage.setItem(preferencesKey + "-scope", prefs.scope);
  localStorage.setItem(preferencesKey + "-provider", prefs.provider);
}

export function clearAiKeys() {
  for (const provider of ["gemini", "groq"] as const) {
    localStorage.removeItem(keyName(provider));
    sessionStorage.removeItem(keyName(provider));
  }
}

export function keyHeaders(prefs: AiPreferences): Record<string, string> {
  const headers: Record<string, string> = {};
  if (prefs[prefs.provider]) headers["x-" + prefs.provider + "-api-key"] = prefs[prefs.provider];
  return headers;
}
