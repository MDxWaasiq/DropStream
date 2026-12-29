import type { Drop } from "./model";

export type BackupAttachment = { name: string; mimeType: string; dataUrl?: string };
export type BackupDrop = Omit<Drop, "attachment"> & { attachment?: BackupAttachment };

function selectRecord(drop: BackupDrop): BackupDrop {
  return {
    id: drop.id, title: drop.title, content: drop.content, type: drop.type,
    channel: drop.channel, tags: [...drop.tags], createdAt: drop.createdAt,
    pinned: drop.pinned, private: drop.private, remindAt: drop.remindAt, done: drop.done,
    summary: drop.summary, embedding_status: drop.embedding_status,
    index_chunks: drop.index_chunks?.map(chunk => ({ text: chunk.text, embedding: chunk.embedding })),
    attachment: drop.attachment ? { name: drop.attachment.name, mimeType: drop.attachment.mimeType, dataUrl: drop.attachment.dataUrl } : undefined,
  };
}

// Enumerate fields explicitly so application preferences and keys cannot enter exports.
export function backupRecord(drop: Drop, dataUrl?: string): BackupDrop {
  return {
    id: drop.id, title: drop.title, content: drop.content, type: drop.type,
    channel: drop.channel, tags: [...drop.tags], createdAt: drop.createdAt,
    pinned: drop.pinned, private: drop.private, remindAt: drop.remindAt, done: drop.done,
    summary: drop.summary, embedding_status: drop.embedding_status,
    index_chunks: drop.index_chunks?.map(chunk => ({ text: chunk.text, embedding: chunk.embedding })),
    attachment: drop.attachment ? { name: drop.attachment.name, mimeType: drop.attachment.type, dataUrl } : undefined,
  };
}

export function formatBackup(drops: BackupDrop[], channels: string[], format: "json" | "markdown"): string {
  const records = drops.map(selectRecord);
  if (format === "json") return JSON.stringify({ version: 1, channels, drops: records }, null, 2);
  return ["# DropStream backup", "Channels: " + channels.join(", "), ...records.map(drop => [
    "## " + drop.title, drop.content,
    "Channel: " + drop.channel + " · " + drop.createdAt,
    drop.tags.map(tag => "#" + tag).join(" "),
    drop.remindAt ? "Reminder: " + drop.remindAt + (drop.done ? " (completed)" : "") : "",
    drop.private ? "Private · Local Only" : "", drop.pinned ? "Pinned" : "",
    drop.summary ?? "",
    drop.attachment ? (drop.attachment.dataUrl
      ? "[" + drop.attachment.name.replace(/[\[\]]/g, "") + "](" + drop.attachment.dataUrl + ")"
      : "Attachment: " + drop.attachment.name) : "",
  ].filter(Boolean).join("\n\n"))].join("\n\n---\n\n");
}
