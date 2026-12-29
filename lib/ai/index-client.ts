import { z } from "zod";
import type { Drop } from "../model";
import { keyHeaders, readAiPreferences } from "./preferences";

const resultSchema = z.object({
  embedding_status: z.enum(["pending", "indexed", "skipped_private", "failed"]),
  chunks: z.array(z.object({ text: z.string(), embedding: z.array(z.number()).length(768).optional() })),
  title: z.string(), summary: z.string().optional(), tags: z.array(z.string()), embedding_error: z.string().optional(),
});

export async function indexDrop(drop: Drop) {
  if (drop.private) return { ...drop, embedding_status: "skipped_private" as const, index_chunks: [], embedding_error: undefined };
  const prefs = readAiPreferences();
  const form = new FormData();
  form.set("drop", JSON.stringify({ title: drop.title.slice(0, 500), content: drop.content.slice(0, 150000), type: drop.type, tags: drop.tags, private: false }));
  if (drop.attachment) {
    const file = drop.attachment;
    const normalized = !file.type && file.name.toLowerCase().endsWith(".pdf")
      ? new File([file], file.name, { type: "application/pdf" }) : file;
    form.set("file", normalized);
  }
  const response = await fetch("/api/index", {
    method: "POST", headers: keyHeaders({ ...prefs, provider: "gemini" }), body: form,
  });
  if (!response.ok) throw new Error("Indexing failed.");
  const result = resultSchema.parse(await response.json() as unknown);
  return {
    ...drop, title: result.title, summary: result.summary, tags: result.tags,
    embedding_status: result.embedding_status, index_chunks: result.chunks, embedding_error: result.embedding_error,
  };
}
