import { describe, expect, it } from "vitest";
import { fuseRanks } from "../lib/ingest/rank";

describe("reciprocal rank fusion", () => {
  it("boosts results present in both signals", () => {
    const ranked = fuseRanks(["a", "b"], [{ id: "c", similarity: .9 }, { id: "b", similarity: .8 }]);
    expect(ranked[0].id).toBe("b");
  });
  it("falls back to keyword rank when vectors are absent", () => {
    expect(fuseRanks(["b", "a"], [], 1).map(item => item.id)).toEqual(["b"]);
    expect(fuseRanks([], [])).toEqual([]);
  });
});
