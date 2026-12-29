import type { Drop } from "./model";

export function clearPrivateIndex(drop: Drop): Drop {
  if (!drop.private) return drop;
  return { ...drop, embedding_status: "skipped_private", index_chunks: [], embedding_error: undefined, summary: undefined };
}
