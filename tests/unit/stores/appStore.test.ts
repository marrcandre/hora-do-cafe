import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it, vi } from "vitest";
import { LEGACY_STORAGE_KEY, STORAGE_KEY } from "../../../src/domain/storageSchema";
import { AudioService } from "../../../src/services/audioService";
import type { StorageAdapter } from "../../../src/services/storageService";
import { TabSyncService } from "../../../src/services/tabSyncService";
import { VibrationService } from "../../../src/services/vibrationService";
import { WakeLockService } from "../../../src/services/wakeLockService";
import { createAppStore } from "../../../src/stores/appStore";

function createMemoryStorage(initial: Record<string, string> = {}): StorageAdapter {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

describe("appStore", () => {
  it("hydrates from legacy horaCafe key and calculates accurately", () => {
    setActivePinia(createPinia());
    const storage = createMemoryStorage({
      [LEGACY_STORAGE_KEY]: JSON.stringify({
        mode: "water",
        water: "500",
        coffee: "30",
        ratio: "16,5",
        theme: "dark",
      }),
    });

    const useStore = createAppStore({ storage });
    const store = useStore();
    expect(store.migratedFromLegacy).toBe(true);
    expect(store.calcMode).toBe("water");
    expect(store.settings.theme).toBe("dark");
    expect(store.calculatorResult.display).toBe("495 ml");
    expect(store.customOpen.coffee).toBe(false);
    expect(store.customOpen.ratio).toBe(false);

    // Custom decimal input in pt-BR
    store.selectCalcPreset("coffee", "custom");
    expect(store.customOpen.coffee).toBe(true);
    store.setCustomCalcInput("coffee", "32,5");
    expect(store.calculatorResult.display).toBe("536 ml");

    // Switching mode to coffee
    store.setCalcMode("coffee");
    expect(store.calculatorResult.label).toBe("Café");
  });

  it("runs independent timer and stopwatch without writing to storage on every tick", async () => {
    setActivePinia(createPinia());
    let currentMs = 1_000;
    const baseStorage = createMemoryStorage();
    const setItemSpy = vi.fn(baseStorage.setItem);
    const storage: StorageAdapter = { ...baseStorage, setItem: setItemSpy };

    const audioService = new AudioService(() => null);
    const unlockSpy = vi.spyOn(audioService, "unlock").mockResolvedValue(true);
    const startAlarmSpy = vi
      .spyOn(audioService, "startAlarm")
      .mockResolvedValue({ playing: true, blocked: false });
    const stopAlarmSpy = vi.spyOn(audioService, "stopAlarm");

    const vibrateFn = vi.fn(() => true);
    const vibrationService = new VibrationService(vibrateFn);
    const wakeLockService = new WakeLockService(
      () => ({
        wakeLock: {
          request: async () => ({
            release: async () => undefined,
            addEventListener: () => undefined,
          }),
        },
      }),
      () => true,
    );
    const tabSyncService = new TabSyncService({ storage, now: () => currentMs });

    const useStore = createAppStore({
      now: () => currentMs,
      storage,
      audioService,
      vibrationService,
      wakeLockService,
      tabSyncService,
    });
    const store = useStore();
    store.start();

    store.selectTimerPreset("30");
    expect(store.timerDisplay).toBe("00:30");

    const savesBeforeStart = setItemSpy.mock.calls.length;
    await store.toggleTimer();
    expect(unlockSpy).toHaveBeenCalledTimes(1);
    expect(store.timer.status).toBe("running");
    expect(store.isTimerDurationLocked).toBe(true);

    // Attempting to change preset while running is ignored
    store.selectTimerPreset("60");
    expect(store.timer.durationMs).toBe(30_000);

    // Start stopwatch simultaneously and switch tab without pausing timer
    store.setActiveTimeTab("chrono");
    store.toggleStopwatch();
    expect(store.stopwatch.status).toBe("running");

    const savesAfterStarts = setItemSpy.mock.calls.length;
    expect(savesAfterStarts).toBeGreaterThan(savesBeforeStart);

    // Reconcile ticks mid-run should NOT write to localStorage
    currentMs += 10_000;
    store.reconcileNow();
    expect(store.timerDisplay).toBe("00:20");
    expect(store.stopwatchDisplay).toBe("00:10");
    expect(setItemSpy.mock.calls.length).toBe(savesAfterStarts);

    // Advance past timer completion -> triggers alarm and persists state transition
    currentMs += 21_000;
    store.reconcileNow();
    await Promise.resolve();
    expect(store.timer.status).toBe("alarm");
    expect(startAlarmSpy).toHaveBeenCalledTimes(1);
    expect(vibrateFn).toHaveBeenCalled();

    // Stopwatch remains running independently
    expect(store.stopwatchDisplay).toBe("00:31");

    // Settings reset must NOT cancel active stopwatch or alarm
    store.restoreDefaultSettings();
    expect(store.timer.status).toBe("alarm");
    expect(store.stopwatch.status).toBe("running");

    // Stop alarm
    store.stopAlarm();
    expect(store.timer.status).toBe("completed");
    expect(stopAlarmSpy).toHaveBeenCalled();

    store.resetCurrentTimer();
    expect(store.timer.status).toBe("idle");

    store.toggleStopwatch();
    expect(store.stopwatch.status).toBe("paused");
    store.resetCurrentStopwatch();
    expect(store.stopwatchDisplay).toBe("00:00");

    store.stop();
  });

  it("recovers running timer and respects restoreLastValues=false on reload", async () => {
    setActivePinia(createPinia());
    const storage = createMemoryStorage();
    let currentMs = 5_000;

    // First session with restoreLastValues=false and running timer
    const useStoreA = createAppStore({ now: () => currentMs, storage });
    const storeA = useStoreA();
    storeA.updateSettings({ restoreLastValues: false, defaultRatio: 16 });
    storeA.setCalcMode("water");
    storeA.selectTimerPreset("60");
    await storeA.toggleTimer();

    // Verify saved payload exists
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();

    // Simulate reload 15s later in a new Pinia instance
    currentMs += 15_000;
    setActivePinia(createPinia());
    const useStoreB = createAppStore({ now: () => currentMs, storage });
    const storeB = useStoreB();
    storeB.start();

    // Calculator reset to defaults due to restoreLastValues=false, but active timer recovered!
    expect(storeB.calcMode).toBe("coffee");
    expect(storeB.calcInputs.ratio).toBe(16);
    expect(storeB.timer.status).toBe("running");
    expect(storeB.timerDisplay).toBe("00:45");
    storeB.stop();
  });

  it("handles custom timer durations, quick theme toggle, testSound, and multi-tab alarm leader failover", async () => {
    let currentMs = 10_000;
    const sharedStorage = createMemoryStorage();
    const listeners: Array<(event: MessageEvent) => void> = [];
    const channelFactory = () => {
      const ch = {
        onmessage: null as ((event: MessageEvent) => void) | null,
        postMessage: (data: unknown) => {
          for (const fn of listeners) fn({ data } as MessageEvent);
        },
        close: vi.fn(),
      };
      listeners.push((event) => ch.onmessage?.(event));
      return ch as unknown as BroadcastChannel;
    };

    const audioA = new AudioService(() => null);
    vi.spyOn(audioA, "unlock").mockResolvedValue(true);
    const startAlarmA = vi
      .spyOn(audioA, "startAlarm")
      .mockResolvedValue({ playing: true, blocked: false });
    const stopAlarmA = vi.spyOn(audioA, "stopAlarm");

    const audioB = new AudioService(() => null);
    vi.spyOn(audioB, "unlock").mockResolvedValue(true);
    const startAlarmB = vi
      .spyOn(audioB, "startAlarm")
      .mockResolvedValue({ playing: false, blocked: true });
    vi.spyOn(audioB, "playTestTone").mockResolvedValue(true);

    setActivePinia(createPinia());
    const storeA = createAppStore({
      now: () => currentMs,
      storage: sharedStorage,
      audioService: audioA,
      vibrationService: new VibrationService(null),
      tabSyncService: new TabSyncService({
        tabId: "tab-a",
        storage: sharedStorage,
        now: () => currentMs,
        channelFactory,
      }),
    })();

    setActivePinia(createPinia());
    const storeB = createAppStore({
      now: () => currentMs,
      storage: sharedStorage,
      audioService: audioB,
      vibrationService: new VibrationService(null),
      tabSyncService: new TabSyncService({
        tabId: "tab-b",
        storage: sharedStorage,
        now: () => currentMs,
        channelFactory,
      }),
    })();

    storeA.start();
    storeB.start();

    storeA.toggleThemeQuick();
    expect(storeA.settings.theme).toBe("dark");
    expect(await storeB.testSound()).toBe(true);

    // Custom timer 1m 30s on tab A
    storeA.selectTimerPreset("custom");
    storeA.setCustomTimerFields(1, 30);
    expect(storeA.timerDisplay).toBe("01:30");

    await storeA.toggleTimer();
    currentMs += 91_000;
    storeA.reconcileNow();
    await Promise.resolve();

    // Tab A holds alarm leader; Tab B shows alarm status without playing duplicate sound
    expect(storeA.timer.status).toBe("alarm");
    expect(storeA.isAlarmLeader).toBe(true);
    expect(startAlarmA).toHaveBeenCalledTimes(1);

    storeB.reconcileNow();
    await Promise.resolve();
    expect(storeB.timer.status).toBe("alarm");
    expect(storeB.isAlarmLeader).toBe(false);
    expect(startAlarmB).not.toHaveBeenCalled();

    // Tab A closes (stop releases lease) -> Tab B takes over leadership
    storeA.stop();
    await Promise.resolve();
    expect(storeB.isAlarmLeader).toBe(true);
    expect(startAlarmB).toHaveBeenCalledTimes(1);
    expect(storeB.audioBlocked).toBe(true);

    // Retry audio after gesture on Tab B
    startAlarmB.mockResolvedValueOnce({ playing: true, blocked: false });
    await storeB.retryAlarmAudio();
    expect(storeB.audioBlocked).toBe(false);

    // Disabling sound stops audio
    storeB.updateSettings({ soundEnabled: false, vibrationEnabled: false });
    await Promise.resolve();

    // Stopping alarm on Tab B propagates and cleans up
    storeB.stopAlarm();
    expect(storeB.timer.status).toBe("completed");
    expect(stopAlarmA).toHaveBeenCalled();
    storeB.stop();
  });
});
