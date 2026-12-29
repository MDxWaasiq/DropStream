import { z } from "zod";
import type { Drop } from "../model";
import { keyHeaders, readAiPreferences } from "./preferences";

const responseSchema = z.object({
  mode: z.enum(["hybrid_rag", "keyword_rag", "keyword_only"]),
  answer: z.string().nullable(),
  citations: z.array(z.object({ dropId: z.string(), reason: z.string() })),
});

export async function askInbox(question: string, candidates: Drop[]) {
  const prefs = readAiPreferences();
  const response = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...keyHeaders(prefs) },
    body: JSON.stringify({
      question, provider: prefs.provider,
      drops: candidates.filter(drop => !drop.private).slice(0, 12).map(drop => ({
        id: drop.id, title: drop.title.slice(0, 500), content: drop.content.slice(0, 15000), private: false,
      })),
    }),
  });
  if (!response.ok) throw new Error("The AI request could not be completed.");
  return responseSchema.parse(await response.json() as unknown);
}
