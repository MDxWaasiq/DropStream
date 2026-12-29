import type { Drop } from "./model";
import { backupRecord } from "./export";

export function searchDrops(drops: Drop[], query: string): Drop[] {
  const terms = query.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  if (!terms.length) return [];
  return drops.map(drop => {
    const text = [drop.title, drop.content, drop.summary ?? "", drop.channel, ...drop.tags, ...(drop.index_chunks ?? []).map(chunk => chunk.text)].join(" ").toLowerCase();
    return { drop, score: terms.filter(term => text.includes(term)).length };
  }).filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score || b.drop.createdAt.localeCompare(a.drop.createdAt))
    .map(result => result.drop);
}

export function exportDrops(drops: Drop[], format: "json" | "markdown"): string {
  const records = drops.map(drop => {
    const { attachment, ...safe } = backupRecord(drop);
    return { ...safe, attachmentName: attachment?.name };
  });
  if (format === "json") return JSON.stringify(records, null, 2);
  return records.map(drop => `## ${drop.title}\n\n${drop.content}\n\nChannel: ${drop.channel} · ${drop.createdAt}\n\n${drop.tags.map(tag => `#${tag}`).join(" ")}${drop.attachmentName ? `\n\nAttachment: ${drop.attachmentName}` : ""}`).join("\n\n---\n\n");
}
