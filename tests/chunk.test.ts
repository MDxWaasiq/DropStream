import { describe, expect, it } from "vitest";
import { chunkText } from "../lib/chunk";

describe("chunking", () => {
  it("handles empty and short input", () => {
    expect(chunkText("   ")).toEqual([]);
    expect(chunkText("Hello", "Title")).toEqual(["Title\n\nHello"]);
  });
  it("limits the number of overlapping chunks", () => {
    const chunks = chunkText("abcdefghij".repeat(500), "", 2);
    expect(chunks).toHaveLength(2);
    expect(chunks[0].slice(-150)).toBe(chunks[1].slice(0, 150));
  });
});
