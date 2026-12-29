import { describe, expect, it, vi } from "vitest";
import { withRetry } from "../lib/ai/retry";

describe("retry", () => {
  it("backs off on transient errors and returns the result", async () => {
    const operation = vi.fn().mockRejectedValueOnce({ status: 429 })
      .mockRejectedValueOnce({ status: 503 }).mockResolvedValueOnce("ok");
    const sleep = vi.fn(async () => {});
    await expect(withRetry(operation, { sleep, baseDelayMs: 10 })).resolves.toBe("ok");
    expect(sleep.mock.calls).toEqual([[10], [20]]);
  });
  it("does not retry other errors", async () => {
    const error = { status: 400 };
    const operation = vi.fn().mockRejectedValue(error);
    await expect(withRetry(operation)).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(1);
  });
  it("stops after the configured attempt count", async () => {
    const operation = vi.fn().mockRejectedValue({ status: 503 });
    await expect(withRetry(operation, { attempts: 2, sleep: async () => {} })).rejects.toEqual({ status: 503 });
    expect(operation).toHaveBeenCalledTimes(2);
  });
});
