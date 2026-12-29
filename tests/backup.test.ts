import { describe, expect, it } from "vitest";
import { backupRecord, formatBackup } from "../lib/export";
import type { Drop } from "../lib/model";

const drop: Drop = {
  id: "one", title: "A note", content: "Text", type: "note", channel: "inbox",
  tags: ["test"], createdAt: "2026-01-01T00:00:00Z", pinned: true, private: false,
};
describe("backup formatting", () => {
  it("exports JSON and Markdown with explicit fields only", () => {
    const polluted = { ...drop, apiKey: "should-not-appear", gemini: "should-not-appear" };
    const record = backupRecord(polluted);
    const extraRecord = { ...record, apiKey: "should-not-appear" };
    const json = formatBackup([extraRecord], ["inbox"], "json");
    const markdown = formatBackup([extraRecord], ["inbox"], "markdown");
    expect(JSON.parse(json).drops[0].title).toBe("A note");
    expect(markdown).toContain("#test");
    for (const output of [json, markdown]) expect(output).not.toContain("should-not-appear");
  });
  it("includes supplied attachment data", () => {
    const record = { ...backupRecord(drop), attachment: { name: "file.txt", mimeType: "text/plain", dataUrl: "data:text/plain;base64,QQ==" } };
    expect(formatBackup([record], ["inbox"], "markdown")).toContain("data:text/plain;base64,QQ==");
  });
});
