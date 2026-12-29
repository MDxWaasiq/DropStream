export type DropType = "note" | "link" | "image" | "file";
export type IndexChunk = { text: string; embedding?: number[] };
export type EmbeddingStatus = "pending" | "indexed" | "skipped_private" | "failed";
export type Drop = {
  id: string;
  title: string;
  content: string;
  type: DropType;
  channel: string;
  tags: string[];
  createdAt: string;
  pinned: boolean;
  private: boolean;
  remindAt?: string;
  done?: boolean;
  attachment?: File;
  summary?: string;
  embedding_status?: EmbeddingStatus;
  embedding_error?: string;
  index_chunks?: IndexChunk[];
};

export const defaultChannels = ["inbox", "links", "notes", "files"];
export const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
