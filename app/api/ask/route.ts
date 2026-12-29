import { z } from "zod";
import { resolveKey } from "@/lib/ai/provider";
import { geminiAnswer } from "@/lib/ai/gemini";
import { groqAnswer } from "@/lib/ai/groq";

const requestSchema = z.object({
  question: z.string().trim().min(1).max(1000),
  provider: z.enum(["gemini", "groq"]),
  drops: z.array(z.object({
    id: z.string().min(1).max(100), title: z.string().max(500),
    content: z.string().max(15000), private: z.boolean(),
  })).max(12),
});

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  const { question, provider } = parsed.data;
  const drops = parsed.data.drops.filter(drop => !drop.private).map(({ id, title, content }) => ({ id, title, content }));
  const resolved = resolveKey(request.headers, provider);
  if (!resolved.key || !drops.length) return Response.json({ mode: "keyword_only", keySource: resolved.source, answer: null, citations: [] });
  try {
    const result = provider === "gemini"
      ? await geminiAnswer(resolved.key, question, drops)
      : await groqAnswer(resolved.key, question, drops);
    if (!result) return Response.json({ error: "The provider returned an invalid answer." }, { status: 502 });
    return Response.json({ mode: "keyword_rag", provider, keySource: resolved.source, ...result });
  } catch {
    return Response.json({ error: "The AI provider could not complete the request." }, { status: 502 });
  }
}
