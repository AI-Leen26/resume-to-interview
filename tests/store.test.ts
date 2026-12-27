import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { clearAll, fresh, load, readInvite, save } from "@/lib/store";

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());

it("deletes the candidate's work but keeps the invite code", () => {
  vi.stubGlobal("location", { search: "?invite=example-code" });
  expect(readInvite()).toBe("example-code");
  save({ ...fresh(), screen: "jobs" });
  expect(load().screen).toBe("jobs");

  clearAll();

  vi.stubGlobal("location", { search: "" });
  expect(load()).toEqual(fresh());
  expect(readInvite()).toBe("example-code");
});
