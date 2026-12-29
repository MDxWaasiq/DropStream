import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { parseCitations } from "../rag/citations";
import { answerPrompt, type ContextDrop } from "./prompts";
import { withRetry } from "./retry";

const descriptionSchema = z.object({
  text: z.string(),
  caption: z.string(),
  tags: z.array(z.string()).max(4),
});

export function geminiClient(apiKey: string) {
  return new GoogleGenAI({ apiKey });
}

export async function embedChunks(apiKey: string, chunks: string[]): Promise<number[][]> {
  const client = geminiClient(apiKey);
  const vectors: number[][] = [];
  for (const chunk of chunks) {
    const result = await withRetry(() => client.models.embedContent({
      model: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2",
      contents: chunk,
      config: { outputDimensionality: 768 },
    }));
    const vector = result.embeddings?.[0]?.values;
    if (!vector || vector.length !== 768) throw new Error("Unexpected embedding dimensions.");
    vectors.push(vector);
  }
  return vectors;
}

export async function geminiAnswer(apiKey: string, question: string, drops: ContextDrop[]) {
  const client = geminiClient(apiKey);
  const result = await withRetry(() => client.models.generateContent({
    model: process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite",
    contents: answerPrompt(question, drops),
    config: { responseMimeType: "application/json" },
  }));
  return parseCitations(result.text ?? "", drops.map(drop => drop.id));
}

export async function describeImage(apiKey: string, data: string, mimeType: string) {
  const client = geminiClient(apiKey);
  const result = await withRetry(() => client.models.generateContent({
    model: process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite",
    contents: [{ role: "user", parts: [
      { text: 'Extract visible text, a concise caption and up to four tags. Return JSON with "text", "caption", "tags".' },
      { inlineData: { data, mimeType } },
    ] }],
    config: { responseMimeType: "application/json" },
  }));
  return descriptionSchema.parse(JSON.parse(result.text ?? "{}") as unknown);
}

export async function suggestTags(apiKey: string, text: string): Promise<string[]> {
  const client = geminiClient(apiKey);
  const result = await withRetry(() => client.models.generateContent({
    model: process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite",
    contents: "Suggest up to four short tags for this text. Return a JSON string array.\n" + text,
    config: { responseMimeType: "application/json" },
  }));
  return z.array(z.string().min(1)).max(4).parse(JSON.parse(result.text ?? "[]") as unknown);
}
