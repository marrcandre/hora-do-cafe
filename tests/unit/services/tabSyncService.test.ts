import { describe, expect, it, vi } from "vitest";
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
  it("elects a single alarm leader per origin and transfers leadership when released or expired", () => {
    let nowMs = 10_000;
    const sharedStorage = createMemoryStorage();

    const tabA = new TabSyncService({
      tabId: "tab-a",
      storage: sharedStorage,
      now: () => nowMs,
    });
    const tabB = new TabSyncService({
      tabId: "tab-b",
      storage: sharedStorage,
      now: () => nowMs,
    });

    // Tab A acquires lease for alarm 5000
    expect(tabA.tryAcquireOrRenewAlarmLease(5000)).toBe(true);
    // Tab B cannot steal active lease
    expect(tabB.tryAcquireOrRenewAlarmLease(5000)).toBe(false);

    // When Tab A closes/releases, Tab B can take over
    tabA.releaseAlarmLease();
    expect(sharedStorage.getItem(ALARM_LEASE_KEY)).toBeNull();
    expect(tabB.tryAcquireOrRenewAlarmLease(5000)).toBe(true);

    // If Tab B hangs and lease TTL (4000ms) expires, Tab A can take over
    nowMs += 4_500;
    expect(tabA.tryAcquireOrRenewAlarmLease(5000)).toBe(true);
  });

  it("propagates state updates and alarm stops across tabs via BroadcastChannel and storage events", () => {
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

    tabA.tryAcquireOrRenewAlarmLease(9000);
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
});
