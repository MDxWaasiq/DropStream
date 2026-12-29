import { describe, expect, it } from "vitest";
import { parseArticle } from "../lib/ingest/article";

describe("article parsing", () => {
  it("extracts metadata from supplied HTML", () => {
    const article = parseArticle('<html><head><title>Example</title><meta name="description" content="A description"></head><body><p>Some article text.</p></body></html>');
    expect(article.title).toBe("Example");
    expect(article.description).toBe("A description");
    expect(article.text).toContain("Some article text.");
  });
});
