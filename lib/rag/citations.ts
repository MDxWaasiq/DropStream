import { z } from "zod";

const answerSchema = z.object({
  answer: z.string().min(1),
  citations: z.array(z.object({ dropId: z.string().min(1), reason: z.string() })),
});
export type GroundedAnswer = z.infer<typeof answerSchema>;

export function parseCitations(output: unknown, candidateIds: Iterable<string>): GroundedAnswer | null {
  let value: unknown = output;
  if (typeof value === "string") {
    try { value = JSON.parse(value); } catch { return null; }
  }
  const parsed = answerSchema.safeParse(value);
  if (!parsed.success) return null;
  const allowed = new Set(candidateIds);
  const seen = new Set<string>();
  return {
    answer: parsed.data.answer,
    citations: parsed.data.citations.filter(citation => {
      if (!allowed.has(citation.dropId) || seen.has(citation.dropId)) return false;
      seen.add(citation.dropId);
      return true;
    }),
  };
}
