import { z } from "zod";
import { parseCitations } from "../rag/citations";
import { answerPrompt, type ContextDrop } from "./prompts";
import { withRetry } from "./retry";

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
});

export async function groqAnswer(apiKey: string, question: string, drops: ContextDrop[]) {
  const output = await withRetry(async () => {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.GROQ_CHAT_MODEL || "openai/gpt-oss-120b",
        messages: [{ role: "user", content: answerPrompt(question, drops) }],
        response_format: { type: "json_object" },
      }),
    });
    if (!response.ok) throw { status: response.status };
    return completionSchema.parse(await response.json() as unknown);
  });
  return parseCitations(output.choices[0].message.content, drops.map(drop => drop.id));
}
