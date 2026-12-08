import { describe, expect, it, vi } from "vitest";
import { acquireCatalogSlot } from "./codex-catalog-limit.js";

describe("catalog helper concurrency", () => {
  it("bounds helpers, reserves the next slot and releases idempotently", async () => {
    const first = await acquireCatalogSlot();
    const second = await acquireCatalogSlot();
    let entered = false;
    const third = acquireCatalogSlot().then(release => { entered = true; return release; });
    await Promise.resolve();
    expect(entered).toBe(false);
    first();
    first();
    const releaseThird = await third;
    expect(entered).toBe(true);
    let fourthEntered = false;
    const fourth = acquireCatalogSlot().then(release => { fourthEntered = true; return release; });
    await Promise.resolve();
    expect(fourthEntered).toBe(false);
    second();
    (await fourth)();
    releaseThird();
  });
  it("expires queued helpers without leaking a slot", async () => {
    vi.useFakeTimers();
    const first = await acquireCatalogSlot();
    const second = await acquireCatalogSlot();
    try {
      const waiting = acquireCatalogSlot();
      const rejected = expect(waiting).rejects.toThrow("queue timed out");
      await vi.advanceTimersByTimeAsync(5_000);
      await rejected;
    } finally {
      first(); second(); vi.useRealTimers();
    }
    (await acquireCatalogSlot())();
  });
});
