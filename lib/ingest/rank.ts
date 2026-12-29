export type VectorMatch = { id: string; similarity: number };
export type RankedMatch = { id: string; score: number };

// Inputs are keyword results in rank order and cosine similarities (higher is better).
export function fuseRanks(keywords: string[], vectors: VectorMatch[] = [], limit = 10, k = 60): RankedMatch[] {
  if (limit <= 0 || k < 0) return [];
  const scores = new Map<string, number>();
  const add = (ids: string[]) => {
    [...new Set(ids)].forEach((id, index) => {
      scores.set(id, (scores.get(id) ?? 0) + 1 / (k + index + 1));
    });
  };
  add(keywords);
  add([...vectors].filter(v => Number.isFinite(v.similarity))
    .sort((a, b) => b.similarity - a.similarity).map(v => v.id));
  return [...scores].map(([id, score]) => ({ id, score }))
    .sort((a, b) => b.score - a.score).slice(0, limit);
}
