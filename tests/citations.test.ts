import { describe, expect, it } from "vitest";
import { parseCitations } from "../lib/rag/citations";

describe("citations", () => {
  it("removes unknown and repeated IDs", () => {
    const result = parseCitations(JSON.stringify({
      answer: "A saved fact",
      citations: [
        { dropId: "one", reason: "Source" },
        { dropId: "unknown", reason: "Missing" },
        { dropId: "one", reason: "Duplicate" },
      ],
    }), ["one"]);
    expect(result?.citations).toEqual([{ dropId: "one", reason: "Source" }]);
  });
  it("rejects malformed JSON and invalid shapes", () => {
    expect(parseCitations("{", [])).toBeNull();
    expect(parseCitations({ answer: 42, citations: [] }, [])).toBeNull();
    expect(parseCitations({ answer: "x", citations: [{}] }, [])).toBeNull();
  });
});
