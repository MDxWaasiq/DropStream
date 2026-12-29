import { chunkText } from "../chunk";
import type { Drop, EmbeddingStatus, IndexChunk } from "../model";
import { describeImage, embedChunks } from "../ai/gemini";
import { parseArticle } from "./article";
import { extractPdf } from "./pdf";

type IndexInput = Pick<Drop, "title" | "content" | "type" | "tags"> & {
  private?: boolean;
  is_private?: boolean;
};
type IndexAi = {
  describeImage: typeof describeImage;
  embedChunks: typeof embedChunks;
};
export type PrepareOptions = {
  fileBytes?: Uint8Array | ArrayBuffer;
  mimeType?: string;
  html?: string;
  geminiKey?: string;
  maxChunks?: number;
  ai?: IndexAi;
};
export type PreparedDrop = {
  embedding_status: EmbeddingStatus;
  chunks: IndexChunk[];
  title: string;
  summary?: string;
  tags: string[];
  embedding_error?: string;
};

export async function prepareDropForIndex(drop: IndexInput, options: PrepareOptions = {}): Promise<PreparedDrop> {
  const base: PreparedDrop = {
    embedding_status: "pending", chunks: [], title: drop.title, tags: [...drop.tags],
  };
  if (drop.private || drop.is_private) return { ...base, embedding_status: "skipped_private" };
  const ai = options.ai ?? { describeImage, embedChunks };
  let text = drop.content;
  try {
    if (options.html !== undefined) {
      // TODO: Connect pre-fetched URL content at the caller boundary.
      const article = parseArticle(options.html);
      base.title = article.title || base.title;
      base.summary = article.description || undefined;
      text = [text, article.text].filter(Boolean).join("\n\n");
    }
    if (options.fileBytes && options.mimeType === "application/pdf") {
      const pdf = await extractPdf(options.fileBytes);
      text = [text, pdf.text].filter(Boolean).join("\n\n");
      if (pdf.imageOnlyOrEmpty) base.summary = "Scanned or image-only PDF; no local text was found.";
    }
    if (options.fileBytes && options.mimeType?.startsWith("image/") && options.geminiKey) {
      const bytes = options.fileBytes instanceof Uint8Array ? options.fileBytes : new Uint8Array(options.fileBytes);
      const image = await ai.describeImage(options.geminiKey, Buffer.from(bytes).toString("base64"), options.mimeType);
      base.summary = image.caption;
      base.tags = [...new Set([...base.tags, ...image.tags].map(tag => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 10);
      text = [text, image.text, image.caption].filter(Boolean).join("\n\n");
    }
    const parts = chunkText(text || base.title, base.title, Math.min(25, options.maxChunks ?? 25));
    base.chunks = parts.map(part => ({ text: part }));
    if (!options.geminiKey || !parts.length) return base;
    const vectors = await ai.embedChunks(options.geminiKey, parts);
    if (vectors.length !== parts.length || vectors.some(vector => vector.length !== 768)) throw new Error("Invalid vector dimensions");
    return { ...base, embedding_status: "indexed", chunks: parts.map((part, i) => ({ text: part, embedding: vectors[i] })) };
  } catch {
    return { ...base, embedding_status: "failed", embedding_error: "Indexing could not be completed. Retry later." };
  }
}

