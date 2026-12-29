import { describe, expect, it } from "vitest";
import { exportDrops, searchDrops } from "../lib/search";
import type { Drop } from "../lib/model";

const drop: Drop = {
  id: "one", title: "Project ideas", content: "A new design", type: "note",
  channel: "notes", tags: ["design"], createdAt: "2026-01-01T12:00:00.000Z",
  pinned: false, private: false,
};
describe("local search and export", () => {
  it("finds matching titles and tags", () => {
    expect(searchDrops([drop], "design")).toEqual([drop]);
    expect(searchDrops([drop], "missing")).toEqual([]);
    expect(searchDrops([drop], "")).toEqual([]);
  });
  it("exports readable records", () => {
    expect(JSON.parse(exportDrops([drop], "json"))[0].title).toBe(drop.title);
    expect(exportDrops([drop], "markdown")).toContain("#design");
  });
});
