/**
 * @file tests/unit/lib/store/saver.test.ts
 * @desc Debounced autosave: pause writes once, edits coalesce, flush saves early, failures surface.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createSaver } from "@/lib/store/saver";

type Rec = { id: string; text: string };

/**
 * Create a saver with a 400 ms delay and spies for save and onResult.
 * @param save - save function, a resolved spy by default
 * @returns the saver and its spies
 */
const setup = (save = vi.fn((_: Rec) => Promise.resolve())) => {
  const onResult = vi.fn();
  return { save, onResult, saver: createSaver<Rec>({ save, delay: 400, onResult }) };
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("createSaver", () => {
  test("edit then pause saves once with the latest record", async () => {
    const { save, saver } = setup();
    saver.queue({ id: "a", text: "one" });
    vi.advanceTimersByTime(399);
    expect(save).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ id: "a", text: "one" });
  });

  test("edits within the pause coalesce and restart the pause", () => {
    const { save, saver } = setup();
    saver.queue({ id: "a", text: "one" });
    vi.advanceTimersByTime(300);
    saver.queue({ id: "a", text: "two" });
    vi.advanceTimersByTime(300);
    expect(save).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ id: "a", text: "two" });
    vi.advanceTimersByTime(1000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  test("flush before the pause ends saves now and not again later", () => {
    const { save, saver } = setup();
    saver.queue({ id: "a", text: "one" });
    saver.flush();
    expect(save).toHaveBeenCalledWith({ id: "a", text: "one" });
    vi.advanceTimersByTime(1000);
    saver.flush();
    expect(save).toHaveBeenCalledTimes(1);
  });

  test("immediate saves without waiting", () => {
    const { save, saver } = setup();
    saver.queue({ id: "a", text: "one" }, true);
    expect(save).toHaveBeenCalledTimes(1);
  });

  test("a waiting edit to another record is written, not dropped", () => {
    const { save, saver } = setup();
    saver.queue({ id: "a", text: "one" });
    saver.queue({ id: "b", text: "two" });
    expect(save).toHaveBeenCalledWith({ id: "a", text: "one" });
    vi.advanceTimersByTime(400);
    expect(save).toHaveBeenLastCalledWith({ id: "b", text: "two" });
  });

  test("drop discards only the matching waiting edit", () => {
    const { save, saver } = setup();
    saver.queue({ id: "a", text: "one" });
    saver.drop("b");
    vi.advanceTimersByTime(400);
    expect(save).toHaveBeenCalledTimes(1);
    saver.queue({ id: "a", text: "two" });
    saver.drop("a");
    vi.advanceTimersByTime(400);
    saver.flush();
    expect(save).toHaveBeenCalledTimes(1);
  });

  test("a rejected write reports failure, the next success clears it", async () => {
    const save = vi.fn((_: Rec): Promise<void> => Promise.reject(new Error("QuotaExceeded")));
    const { onResult, saver } = setup(save);
    saver.queue({ id: "a", text: "one" }, true);
    await vi.runAllTimersAsync();
    expect(onResult).toHaveBeenLastCalledWith(false);
    save.mockImplementation(() => Promise.resolve());
    saver.queue({ id: "a", text: "two" }, true);
    await vi.runAllTimersAsync();
    expect(onResult).toHaveBeenLastCalledWith(true);
  });
});
