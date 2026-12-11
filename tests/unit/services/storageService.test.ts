import { describe, expect, it } from "vitest";
import { createDefaultSessionSnapshot } from "../../../src/domain/settings";
import { LEGACY_STORAGE_KEY, STORAGE_KEY } from "../../../src/domain/storageSchema";
import {
  clearSessionSnapshot,
  loadSessionSnapshot,
  saveSessionSnapshot,
  type StorageAdapter,
} from "../../../src/services/storageService";

function createMemoryStorage(initial: Record<string, string> = {}): StorageAdapter {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe("storageService", () => {
  it("loads defaults safely when storage is unavailable or throws", () => {
    expect(loadSessionSnapshot(null)).toEqual({
      snapshot: createDefaultSessionSnapshot(),
      migratedFromLegacy: false,
      storageAvailable: false,
    });
    expect(saveSessionSnapshot(createDefaultSessionSnapshot(), null)).toBe(false);
    expect(clearSessionSnapshot(null)).toBe(false);

    const broken: StorageAdapter = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(loadSessionSnapshot(broken).storageAvailable).toBe(false);
    expect(saveSessionSnapshot(createDefaultSessionSnapshot(), broken)).toBe(false);
    expect(clearSessionSnapshot(broken)).toBe(false);
  });

  it("migrates legacy horaCafe key and handles quota failures gracefully", () => {
    const adapter = createMemoryStorage({
      [LEGACY_STORAGE_KEY]: JSON.stringify({
        mode: "ratio",
        water: 600,
        coffee: 40,
        ratio: 15,
        theme: "dark",
      }),
    });

    const loaded = loadSessionSnapshot(adapter);
    expect(loaded.migratedFromLegacy).toBe(true);
    expect(loaded.snapshot.calcMode).toBe("ratio");
    expect(loaded.snapshot.settings.theme).toBe("dark");
    expect(adapter.getItem(STORAGE_KEY)).not.toBeNull();

    // Subsequent load uses v1 key directly
    const secondLoad = loadSessionSnapshot(adapter);
    expect(secondLoad.migratedFromLegacy).toBe(false);
    expect(secondLoad.snapshot.calcInputs.water).toBe(600);

    // Clear works
    expect(clearSessionSnapshot(adapter)).toBe(true);
    expect(adapter.getItem(STORAGE_KEY)).toBeNull();
  });

  it("falls back when current storage is corrupted", () => {
    const adapter = createMemoryStorage({ [STORAGE_KEY]: "{not-json" });
    const loaded = loadSessionSnapshot(adapter);
    expect(loaded.storageAvailable).toBe(true);
    expect(loaded.snapshot).toEqual(createDefaultSessionSnapshot());
  });
});
