export function chunkText(text: string, title = "", maxChunks = 25): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized || maxChunks <= 0) return [];
  const chunks: string[] = [];
  let start = 0;
  while (start < normalized.length && chunks.length < maxChunks) {
    let end = Math.min(start + 1000, normalized.length);
    if (end < normalized.length) {
      const boundary = normalized.lastIndexOf(" ", end);
      if (boundary > start + 700) end = boundary;
    }
    const part = normalized.slice(start, end).trim();
    if (part) chunks.push(chunks.length === 0 && title ? `${title.slice(0, 200)}\n\n${part}` : part);
    if (end === normalized.length) break;
    start = Math.max(start + 1, end - 150);
  }
  return chunks;
}
