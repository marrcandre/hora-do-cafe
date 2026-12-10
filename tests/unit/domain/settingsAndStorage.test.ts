import { describe, expect, it } from "vitest";
import {
  buildTimerSelectionFromDuration,
  createDefaultSessionSnapshot,
  DEFAULT_SETTINGS,
  isThemePreference,
  isTimeTab,
  resolveDurationFromSelection,
  resolveInitialSessionState,
} from "../../../src/domain/settings";
import {
  LEGACY_STORAGE_KEY,
  migrateLegacyState,
  parsePersistedState,
  SCHEMA_VERSION,
  serializePersistedState,
  STORAGE_KEY,
} from "../../../src/domain/storageSchema";
import { startOrResumeStopwatch } from "../../../src/domain/stopwatch";
import { startOrResumeTimer } from "../../../src/domain/timer";

describe("settings and session precedence", () => {
  it("validates theme and time tab preferences", () => {
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("light")).toBe(true);
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("sepia")).toBe(false);

    expect(isTimeTab("timer")).toBe(true);
    expect(isTimeTab("chrono")).toBe(true);
    expect(isTimeTab("alarm")).toBe(false);
  });

  it("builds and resolves timer selection for presets and custom durations", () => {
    const presetSelection = buildTimerSelectionFromDuration(240_000);
    expect(presetSelection.mode).toBe("preset");
    expect(resolveDurationFromSelection(presetSelection)).toBe(240_000);

    const customSelection = buildTimerSelectionFromDuration(95_000);
    expect(customSelection).toEqual({
      mode: "custom",
      presetSeconds: 240,
      customMinutes: 1,
      customSeconds: 35,
    });
    expect(resolveDurationFromSelection(customSelection)).toBe(95_000);

    expect(
      resolveDurationFromSelection({
        mode: "preset",
        presetSeconds: 999,
        customMinutes: 0,
        customSeconds: 0,
      }),
    ).toBe(0);
  });

  it("falls back safely on invalid default settings", () => {
    const snap = createDefaultSessionSnapshot({
      ...DEFAULT_SETTINGS,
      defaultRatio: -5,
      defaultTimerDurationMs: 0,
    });
    expect(snap.settings.defaultRatio).toBe(15);
    expect(snap.settings.defaultTimerDurationMs).toBe(240_000);
  });

  it("resolves initial session according to restoreLastValues while keeping active clocks", () => {
    expect(resolveInitialSessionState(null)).toEqual(createDefaultSessionSnapshot());

    const base = createDefaultSessionSnapshot();
    const customized = {
      ...base,
      calcMode: "water" as const,
      calcInputs: { water: 900, coffee: 45, ratio: 18 },
      settings: {
        ...base.settings,
        defaultRatio: 16,
        defaultTimerDurationMs: 180_000,
        restoreLastValues: true,
      },
    };
    expect(resolveInitialSessionState(customized)).toEqual(customized);

    // When restoreLastValues is false and clocks are idle, resets calculator & timer to defaults
    const noRestoreIdle = {
      ...customized,
      settings: { ...customized.settings, restoreLastValues: false },
    };
    const resolvedIdle = resolveInitialSessionState(noRestoreIdle);
    expect(resolvedIdle.calcMode).toBe("coffee");
    expect(resolvedIdle.calcInputs.ratio).toBe(16);
    expect(resolvedIdle.timer.durationMs).toBe(180_000);

    // When restoreLastValues is false but timer & stopwatch are running, preserves active clocks
    const withActiveClocks = {
      ...noRestoreIdle,
      timer: startOrResumeTimer(noRestoreIdle.timer, 10_000),
      stopwatch: startOrResumeStopwatch(noRestoreIdle.stopwatch, 10_000),
      activeTimeTab: "chrono" as const,
    };
    const resolvedActive = resolveInitialSessionState(withActiveClocks);
    expect(resolvedActive.calcMode).toBe("coffee");
    expect(resolvedActive.timer.status).toBe("running");
    expect(resolvedActive.stopwatch.status).toBe("running");
    expect(resolvedActive.activeTimeTab).toBe("chrono");
  });
});

describe("storageSchema and legacy migration", () => {
  it("exports versioned keys", () => {
    expect(STORAGE_KEY).toBe("horaDoCafe:v1");
    expect(LEGACY_STORAGE_KEY).toBe("horaCafe");
    expect(SCHEMA_VERSION).toBe(1);
  });

  it("round-trips valid persisted state across all timer and stopwatch states", () => {
    const base = createDefaultSessionSnapshot();
    const rawIdle = serializePersistedState(base);
    expect(parsePersistedState(rawIdle)).toEqual(base);

    const runningTimer = startOrResumeTimer(base.timer, 5_000);
    const runningStopwatch = startOrResumeStopwatch(base.stopwatch, 5_000);
    const runningSnap = { ...base, timer: runningTimer, stopwatch: runningStopwatch };
    expect(parsePersistedState(serializePersistedState(runningSnap))).toEqual(runningSnap);

    const pausedSnap = {
      ...base,
      timer: {
        ...runningTimer,
        status: "paused" as const,
        deadlineMs: null,
        lastClockMs: null,
      },
      stopwatch: {
        ...runningStopwatch,
        status: "paused" as const,
        startedAtMs: null,
        lastClockMs: null,
      },
    };
    expect(parsePersistedState(serializePersistedState(pausedSnap))).toEqual(pausedSnap);

    const alarmSnap = {
      ...base,
      timer: {
        status: "alarm" as const,
        durationMs: 240_000,
        remainingMs: 0,
        deadlineMs: null,
        lastClockMs: null,
        alarmStartedAtMs: 245_000,
      },
    };
    expect(parsePersistedState(serializePersistedState(alarmSnap))).toEqual(alarmSnap);

    const completedSnap = {
      ...base,
      timer: {
        status: "completed" as const,
        durationMs: 240_000,
        remainingMs: 0,
        deadlineMs: null,
        lastClockMs: null,
        alarmStartedAtMs: null,
      },
    };
    expect(parsePersistedState(serializePersistedState(completedSnap))).toEqual(completedSnap);
  });

  it("rejects corrupted payloads and sanitizes partial invalid fields safely", () => {
    expect(parsePersistedState(null)).toBeNull();
    expect(parsePersistedState("{invalid json")).toBeNull();
    expect(parsePersistedState("[]")).toBeNull();
    expect(parsePersistedState(JSON.stringify({ version: 99, snapshot: {} }))).toBeNull();

    // Corrupted subfields fall back cleanly to defaults
    const partiallyCorrupted = JSON.stringify({
      version: 1,
      snapshot: {
        settings: "bad",
        calcMode: "invalid",
        calcInputs: "bad",
        customInputs: { water: -1, coffee: "x", ratio: 0 },
        timerSelection: {
          mode: "custom",
          presetSeconds: 999,
          customMinutes: -1,
          customSeconds: 80,
        },
        timer: { status: "running", durationMs: 60_000, deadlineMs: "not-a-number" },
        stopwatch: { status: "running", accumulatedMs: -10, startedAtMs: "bad" },
        activeTimeTab: "invalid",
      },
    });
    const sanitized = parsePersistedState(partiallyCorrupted);
    expect(sanitized).not.toBeNull();
    expect(sanitized?.calcMode).toBe("coffee");
    expect(sanitized?.timer.status).toBe("idle");
    expect(sanitized?.stopwatch.status).toBe("idle");

    // Partial valid timer edge cases (paused with 0 remaining, alarm without timestamp, running without lastClockMs)
    const edgeCases = JSON.stringify({
      version: 1,
      snapshot: {
        settings: {
          theme: "invalid",
          defaultRatio: 0,
          defaultTimerDurationMs: -1,
          restoreLastValues: "yes",
          soundEnabled: 1,
          vibrationEnabled: null,
          keepScreenAwake: "true",
        },
        calcInputs: { water: 400, coffee: 25, ratio: 16 },
        timerSelection: "invalid",
        timer: {
          status: "paused",
          durationMs: 60_000,
          remainingMs: 0,
        },
        stopwatch: {
          status: "invalid",
        },
      },
    });
    const parsedEdges = parsePersistedState(edgeCases);
    expect(parsedEdges?.timer.status).toBe("idle");
    expect(parsedEdges?.stopwatch.status).toBe("idle");

    const invalidTimerRecord = JSON.stringify({
      version: 1,
      snapshot: {
        timer: "corrupted",
        stopwatch: "corrupted",
      },
    });
    const parsedInvalidRecords = parsePersistedState(invalidTimerRecord);
    expect(parsedInvalidRecords?.timer.status).toBe("idle");
    expect(parsedInvalidRecords?.stopwatch.status).toBe("idle");

    const invalidDurationTimer = JSON.stringify({
      version: 1,
      snapshot: {
        timer: { status: "idle", durationMs: -50 },
      },
    });
    expect(parsePersistedState(invalidDurationTimer)?.timer.durationMs).toBe(240_000);

    const pausedWithoutRemaining = JSON.stringify({
      version: 1,
      snapshot: {
        timer: { status: "paused", durationMs: 90_000, remainingMs: "invalid" },
      },
    });
    expect(parsePersistedState(pausedWithoutRemaining)?.timer.remainingMs).toBe(90_000);

    const runningWithoutLastClock = JSON.stringify({
      version: 1,
      snapshot: {
        timer: { status: "running", durationMs: 60_000, deadlineMs: 90_000 },
        stopwatch: { status: "running", accumulatedMs: 100, startedAtMs: 500 },
      },
    });
    const parsedRunning = parsePersistedState(runningWithoutLastClock);
    expect(parsedRunning?.timer.lastClockMs).toBeNull();
    expect(parsedRunning?.timer.remainingMs).toBe(60_000);
    expect(parsedRunning?.stopwatch.lastClockMs).toBeNull();

    const alarmNoTimestamp = JSON.stringify({
      version: 1,
      snapshot: {
        timer: { status: "alarm", durationMs: 60_000 },
      },
    });
    expect(parsePersistedState(alarmNoTimestamp)?.timer.alarmStartedAtMs).toBeNull();
  });

  it("migrates legacy horaCafe payloads safely", () => {
    expect(migrateLegacyState(null)).toBeNull();
    expect(migrateLegacyState("{bad")).toBeNull();
    expect(migrateLegacyState('"str"')).toBeNull();

    const migrated = migrateLegacyState(
      JSON.stringify({
        mode: "water",
        water: "600",
        coffee: "35,5",
        ratio: 16.5,
        theme: "dark",
      }),
    );
    expect(migrated?.calcMode).toBe("water");
    expect(migrated?.calcInputs).toEqual({ water: 600, coffee: 35.5, ratio: 16.5 });
    expect(migrated?.settings.theme).toBe("dark");

    const migratedInvalidFields = migrateLegacyState(
      JSON.stringify({
        mode: "unknown",
        water: -10,
        coffee: null,
        ratio: "abc",
        theme: "light",
      }),
    );
    expect(migratedInvalidFields?.calcMode).toBe("coffee");
    expect(migratedInvalidFields?.calcInputs).toEqual({ water: 500, coffee: 33, ratio: 15 });
    expect(migratedInvalidFields?.settings.theme).toBe("light");

    const migratedValidNumericLegacy = migrateLegacyState(
      JSON.stringify({
        mode: "ratio",
        water: 600,
        coffee: 40,
        ratio: 0,
        theme: "dark",
      }),
    );
    expect(migratedValidNumericLegacy?.calcInputs).toEqual({
      water: 600,
      coffee: 40,
      ratio: 15,
    });
  });
});
