import { beforeEach, describe, expect, it, vi } from "vitest";
import { prepareDropForIndex } from "../lib/ingest/pipeline";
import { clearPrivateIndex } from "../lib/index-state";
import type { Drop } from "../lib/model";

vi.mock("../lib/ingest/pdf", () => ({
  extractPdf: vi.fn(async () => ({ text: "Extracted invoice total is 42 dollars.", totalPages: 1, imageOnlyOrEmpty: false })),
}));

const drop: Drop = {
  id: "one", title: "Invoice", content: "Saved note", type: "note", channel: "inbox",
  tags: [], private: false, pinned: false, createdAt: "2026-01-01T00:00:00Z",
};
const ai = {
  describeImage: vi.fn(async () => ({ text: "Visible text", caption: "A picture", tags: ["PHOTO", "Blue"] })),
  embedChunks: vi.fn(async (_key: string, chunks: string[]) => chunks.map(() => Array<number>(768).fill(.1))),
};
beforeEach(() => vi.clearAllMocks());

describe("index preparation", () => {
  it("skips private drops before parsing or calling AI", async () => {
    const result = await prepareDropForIndex({ ...drop, is_private: true }, {
      geminiKey: "test", mimeType: "image/png", fileBytes: new Uint8Array([1]), html: "<p>private</p>", ai,
    });
    expect(result.embedding_status).toBe("skipped_private");
    expect(result.chunks).toEqual([]);
    expect(ai.describeImage).not.toHaveBeenCalled();
    expect(ai.embedChunks).not.toHaveBeenCalled();
  });
  it("keeps keyword chunks when no key is configured", async () => {
    const result = await prepareDropForIndex(drop, { ai });
    expect(result.embedding_status).toBe("pending");
    expect(result.chunks[0].text).toContain("Saved note");
    expect(ai.embedChunks).not.toHaveBeenCalled();
  });
  it("chunks extracted PDF and HTML text", async () => {
    const pdf = await prepareDropForIndex({ ...drop, type: "file" }, { fileBytes: new Uint8Array([1]), mimeType: "application/pdf" });
    expect(pdf.chunks[0].text).toContain("invoice total");
    const article = await prepareDropForIndex(drop, { html: "<html><head><title>Article</title></head><body><p>Article body text.</p></body></html>" });
    expect(article.title).toBe("Article");
    expect(article.chunks[0].text).toContain("Article body text.");
  });
  it("describes images and embeds chunks when configured", async () => {
    const result = await prepareDropForIndex({ ...drop, type: "image" }, {
      fileBytes: new Uint8Array([1]), mimeType: "image/png", geminiKey: "test", ai,
    });
    expect(result.embedding_status).toBe("indexed");
    expect(result.tags).toEqual(["photo", "blue"]);
    expect(result.chunks[0].embedding).toHaveLength(768);
  });
  it("clears index metadata when a drop becomes private", () => {
    expect(clearPrivateIndex({ ...drop, private: true, index_chunks: [{ text: "old" }], embedding_error: "old" }))
      .toMatchObject({ embedding_status: "skipped_private", index_chunks: [], embedding_error: undefined });
  });
});
