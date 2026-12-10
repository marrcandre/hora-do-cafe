import { afterEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEY } from "../../../src/domain/storageSchema";
import type { StorageAdapter } from "../../../src/services/storageService";
import { ALARM_LEASE_KEY, TabSyncService } from "../../../src/services/tabSyncService";

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

describe("TabSyncService", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("elects a single alarm leader per origin and transfers leadership when released or expired", async () => {
    let nowMs = 10_000;
    const sharedStorage = createMemoryStorage();

    const tabA = new TabSyncService({
      tabId: "tab-a",
      storage: sharedStorage,
      now: () => nowMs,
      channelFactory: () => {
        throw new Error("BroadcastChannel unavailable in this fallback test");
      },
    });
    const tabB = new TabSyncService({
      tabId: "tab-b",
      storage: sharedStorage,
      now: () => nowMs,
      channelFactory: () => {
        throw new Error("BroadcastChannel unavailable in this fallback test");
      },
    });

    // Tab A acquires lease for alarm 5000
    expect(await tabA.tryAcquireOrRenewAlarmLease(5000)).toBe(true);
    // Tab B cannot steal active lease
    expect(await tabB.tryAcquireOrRenewAlarmLease(5000)).toBe(false);

    // When Tab A closes/releases, Tab B can take over
    tabA.releaseAlarmLease();
    expect(sharedStorage.getItem(ALARM_LEASE_KEY)).toBeNull();
    expect(await tabB.tryAcquireOrRenewAlarmLease(5000)).toBe(true);

    // If Tab B hangs and lease TTL (4000ms) expires, Tab A can take over
    nowMs += 4_500;
    expect(await tabA.tryAcquireOrRenewAlarmLease(5000)).toBe(true);
  });

  it("propagates state updates and alarm stops across tabs via BroadcastChannel and storage events", async () => {
    const listeners: Array<(event: MessageEvent) => void> = [];
    const createMockChannel = () => {
      const channel = {
        onmessage: null as ((event: MessageEvent) => void) | null,
        postMessage: (data: unknown) => {
          for (const fn of listeners) {
            fn({ data } as MessageEvent);
          }
        },
        close: vi.fn(),
      };
      listeners.push((event) => channel.onmessage?.(event));
      return channel as unknown as BroadcastChannel;
    };

    const sharedStorage = createMemoryStorage();
    const tabA = new TabSyncService({
      tabId: "tab-a",
      storage: sharedStorage,
      channelFactory: createMockChannel,
    });
    const tabB = new TabSyncService({
      tabId: "tab-b",
      storage: sharedStorage,
      channelFactory: createMockChannel,
    });

    const onRemoteStateChangedB = vi.fn();
    const onRemoteAlarmStoppedB = vi.fn();
    const onLeaseReleasedB = vi.fn();

    tabA.start({
      onRemoteStateChanged: vi.fn(),
      onRemoteAlarmStopped: vi.fn(),
      onLeaseReleased: vi.fn(),
    });
    tabB.start({
      onRemoteStateChanged: onRemoteStateChangedB,
      onRemoteAlarmStopped: onRemoteAlarmStoppedB,
      onLeaseReleased: onLeaseReleasedB,
    });

    await tabA.tryAcquireOrRenewAlarmLease(9000);
    tabA.broadcastStateUpdated();
    expect(onRemoteStateChangedB).toHaveBeenCalledTimes(1);

    tabA.broadcastAlarmStopped();
    expect(onRemoteAlarmStoppedB).toHaveBeenCalledTimes(1);
    expect(onLeaseReleasedB).toHaveBeenCalledTimes(1);

    // Storage fallback event
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
    expect(onRemoteStateChangedB).toHaveBeenCalledTimes(2);

    window.dispatchEvent(new StorageEvent("storage", { key: ALARM_LEASE_KEY, newValue: null }));
    expect(onLeaseReleasedB).toHaveBeenCalledTimes(2);

    tabA.stop();
    tabB.stop();
  });

  it("does not fail construction when the browser blocks localStorage access", () => {
    const blockedWindow = Object.defineProperty({}, "localStorage", {
      get() {
        throw new DOMException("Storage is blocked", "SecurityError");
      },
    });
    vi.stubGlobal("window", blockedWindow);

    expect(() => new TabSyncService()).not.toThrow();
  });

  it("uses Web Locks for one alarm leader when localStorage is unavailable", async () => {
    let held = false;
    const lockManager = {
      request: vi.fn(
        async (
          _name: string,
          _options: unknown,
          callback: (lock: object | null) => Promise<void>,
        ) => {
          if (held) {
            return callback(null);
          }
          held = true;
          try {
            return await callback({});
          } finally {
            held = false;
          }
        },
      ),
    };
    vi.stubGlobal("navigator", { locks: lockManager });

    const tabA = new TabSyncService({ storage: null });
    const tabB = new TabSyncService({ storage: null });

    expect(await tabA.tryAcquireOrRenewAlarmLease(12_000)).toBe(true);
    expect(await tabB.tryAcquireOrRenewAlarmLease(12_000)).toBe(false);

    tabA.releaseAlarmLease();
    await vi.waitFor(async () =>
      expect(await tabB.tryAcquireOrRenewAlarmLease(12_000)).toBe(true),
    );

    tabA.stop();
    tabB.stop();
  });

  it("falls back to the storage lease when Web Locks throws synchronously", async () => {
    const storage = createMemoryStorage();
    const lockManager = {
      request: () => {
        throw new Error("Web Locks unavailable");
      },
    };
    const noChannel = () => {
      throw new Error("BroadcastChannel unavailable");
    };
    const tabA = new TabSyncService({
      tabId: "tab-a",
      storage,
      lockManager,
      channelFactory: noChannel,
    });
    const tabB = new TabSyncService({
      tabId: "tab-b",
      storage,
      lockManager,
      channelFactory: noChannel,
    });

    expect(await tabA.tryAcquireOrRenewAlarmLease(22_000)).toBe(true);
    expect(await tabB.tryAcquireOrRenewAlarmLease(22_000)).toBe(false);
    tabA.stop();
    tabB.stop();
  });

  it("falls back to the storage lease when BroadcastChannel cannot post claims", async () => {
    const storage = createMemoryStorage();
    const brokenChannelFactory = () =>
      ({
        onmessage: null,
        postMessage: () => {
          throw new Error("BroadcastChannel post failed");
        },
        close: vi.fn(),
      }) as unknown as BroadcastChannel;
    const options = {
      storage,
      lockManager: null,
      channelFactory: brokenChannelFactory,
    };
    const tabA = new TabSyncService({ ...options, tabId: "tab-a" });
    const tabB = new TabSyncService({ ...options, tabId: "tab-b" });

    expect(await tabA.tryAcquireOrRenewAlarmLease(23_000)).toBe(true);
    expect(await tabB.tryAcquireOrRenewAlarmLease(23_000)).toBe(false);
    tabA.stop();
    tabB.stop();
  });

  it("uses BroadcastChannel arbitration before the non-atomic storage lease fallback", async () => {
    const listeners: Array<(event: MessageEvent) => void> = [];
    const channelFactory = () => {
      const channel = {
        onmessage: null as ((event: MessageEvent) => void) | null,
        postMessage: (data: unknown) => {
          for (const listener of listeners) listener({ data } as MessageEvent);
        },
        close: vi.fn(),
      };
      listeners.push((event) => channel.onmessage?.(event));
      return channel as unknown as BroadcastChannel;
    };
    const options = { storage: createMemoryStorage(), lockManager: null, channelFactory };
    const tabA = new TabSyncService({ ...options, tabId: "tab-a" });
    const tabB = new TabSyncService({ ...options, tabId: "tab-b" });
    const callbacks = {
      onRemoteStateChanged: vi.fn(),
      onRemoteAlarmStopped: vi.fn(),
      onLeaseReleased: vi.fn(),
    };
    tabA.start(callbacks);
    tabB.start(callbacks);

    const leaders = await Promise.all([
      tabA.tryAcquireOrRenewAlarmLease(12_000),
      tabB.tryAcquireOrRenewAlarmLease(12_000),
    ]);

    expect(leaders).toEqual([true, false]);
    tabA.releaseAlarmLease();
    expect(await tabB.tryAcquireOrRenewAlarmLease(12_000)).toBe(true);

    tabA.stop();
    tabB.stop();
  });

  it("does not let a later lower-id tab preempt an active BroadcastChannel leader", async () => {
    const listeners: Array<(event: MessageEvent) => void> = [];
    const channelFactory = () => {
      const channel = {
        onmessage: null as ((event: MessageEvent) => void) | null,
        postMessage: (data: unknown) => {
          for (const listener of listeners) listener({ data } as MessageEvent);
        },
        close: vi.fn(),
      };
      listeners.push((event) => channel.onmessage?.(event));
      return channel as unknown as BroadcastChannel;
    };
    const options = { storage: null, lockManager: null, channelFactory };
    const tabZ = new TabSyncService({ ...options, tabId: "tab-z" });
    const tabA = new TabSyncService({ ...options, tabId: "tab-a" });
    const callbacks = {
      onRemoteStateChanged: vi.fn(),
      onRemoteAlarmStopped: vi.fn(),
      onLeaseReleased: vi.fn(),
    };
    tabZ.start(callbacks);
    tabA.start(callbacks);

    expect(await tabZ.tryAcquireOrRenewAlarmLease(24_000)).toBe(true);
    expect(await tabA.tryAcquireOrRenewAlarmLease(24_000)).toBe(false);
    expect(await tabZ.tryAcquireOrRenewAlarmLease(24_000)).toBe(true);

    tabZ.stop();
    tabA.stop();
  });
});
