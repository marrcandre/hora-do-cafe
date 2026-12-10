import { resolveInitialSessionState, type SessionSnapshot } from "../domain/settings";
import {
  LEGACY_STORAGE_KEY,
  migrateLegacyState,
  parsePersistedState,
  serializePersistedState,
  STORAGE_KEY,
} from "../domain/storageSchema";

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LoadSessionResult {
  snapshot: SessionSnapshot;
  migratedFromLegacy: boolean;
  storageAvailable: boolean;
}

function getDefaultAdapter(): StorageAdapter | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadSessionSnapshot(
  adapter: StorageAdapter | null = getDefaultAdapter(),
): LoadSessionResult {
  if (!adapter) {
    return {
      snapshot: resolveInitialSessionState(null),
      migratedFromLegacy: false,
      storageAvailable: false,
    };
  }

  try {
    const rawCurrent = adapter.getItem(STORAGE_KEY);
    const parsedCurrent = parsePersistedState(rawCurrent);
    if (parsedCurrent) {
      return {
        snapshot: resolveInitialSessionState(parsedCurrent),
        migratedFromLegacy: false,
        storageAvailable: true,
      };
    }

    const rawLegacy = adapter.getItem(LEGACY_STORAGE_KEY);
    const migrated = migrateLegacyState(rawLegacy);
    if (migrated) {
      try {
        adapter.setItem(STORAGE_KEY, serializePersistedState(migrated));
      } catch {
        // Ignore persistence errors during migration; in-memory state remains valid.
      }
      return {
        snapshot: resolveInitialSessionState(migrated),
        migratedFromLegacy: true,
        storageAvailable: true,
      };
    }

    return {
      snapshot: resolveInitialSessionState(null),
      migratedFromLegacy: false,
      storageAvailable: true,
    };
  } catch {
    return {
      snapshot: resolveInitialSessionState(null),
      migratedFromLegacy: false,
      storageAvailable: false,
    };
  }
}

export function saveSessionSnapshot(
  snapshot: SessionSnapshot,
  adapter: StorageAdapter | null = getDefaultAdapter(),
): boolean {
  if (!adapter) {
    return false;
  }

  try {
    adapter.setItem(STORAGE_KEY, serializePersistedState(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function clearSessionSnapshot(
  adapter: StorageAdapter | null = getDefaultAdapter(),
): boolean {
  if (!adapter) {
    return false;
  }

  try {
    adapter.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
