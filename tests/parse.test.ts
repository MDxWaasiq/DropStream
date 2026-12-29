import { describe, expect, it } from "vitest";
import { parseComposer } from "../lib/parse";

describe("composer parsing", () => {
  it("extracts tags, URL and a reminder", () => {
    const result = parseComposer("Read https://example.com #Design #design @tomorrow 9am", new Date(2026, 0, 5, 12));
    expect(result.tags).toEqual(["design"]);
    expect(result.url).toBe("https://example.com");
    expect(result.content).toBe("Read https://example.com");
    expect(new Date(result.remindAt!).getDate()).toBe(6);
    expect(new Date(result.remindAt!).getHours()).toBe(9);
  });
  it("keeps ordinary text intact", () => {
    expect(parseComposer("A simple note").content).toBe("A simple note");
  });
});
