import {
  DEFAULT_CALC_INPUTS,
  DEFAULT_CALC_MODE,
  isCalcMode,
  isPositiveFinite,
  type CalcInputs,
  type CalcMode,
} from "./calculator";
import { isTimerPresetSeconds } from "./presets";
import {
  createDefaultSessionSnapshot,
  DEFAULT_SETTINGS,
  isThemePreference,
  isTimeTab,
  resolveDurationFromSelection,
  type AppSettings,
  type CustomInputsState,
  type SessionSnapshot,
  type TimerSelectionState,
} from "./settings";
import {
  createInitialStopwatchState,
  isStopwatchStatus,
  type StopwatchState,
} from "./stopwatch";
import {
  createInitialTimerState,
  isTimerStatus,
  MAX_CUSTOM_MINUTES,
  MAX_CUSTOM_SECONDS,
  type TimerState,
} from "./timer";

export const STORAGE_KEY = "horaDoCafe:v1";
export const LEGACY_STORAGE_KEY = "horaCafe";
export const SCHEMA_VERSION = 1;

export interface PersistedStateV1 {
  version: 1;
  snapshot: SessionSnapshot;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteNumberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function positiveFiniteOr(value: unknown, fallback: number): number {
  return typeof value === "number" && isPositiveFinite(value) ? value : fallback;
}

function coercePositiveNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return isPositiveFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const parsed = Number(value.trim().replace(",", "."));
    return isPositiveFinite(parsed) ? parsed : null;
  }
  return null;
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function integerInRangeOr(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max
    ? value
    : fallback;
}

function sanitizeSettings(raw: unknown): AppSettings {
  if (!isRecord(raw)) {
    return { ...DEFAULT_SETTINGS };
  }

  return {
    theme: isThemePreference(raw.theme) ? raw.theme : DEFAULT_SETTINGS.theme,
    defaultRatio: positiveFiniteOr(raw.defaultRatio, DEFAULT_SETTINGS.defaultRatio),
    defaultTimerDurationMs: Math.round(
      positiveFiniteOr(raw.defaultTimerDurationMs, DEFAULT_SETTINGS.defaultTimerDurationMs),
    ),
    restoreLastValues: booleanOr(raw.restoreLastValues, DEFAULT_SETTINGS.restoreLastValues),
    soundEnabled: booleanOr(raw.soundEnabled, DEFAULT_SETTINGS.soundEnabled),
    vibrationEnabled: booleanOr(raw.vibrationEnabled, DEFAULT_SETTINGS.vibrationEnabled),
    keepScreenAwake: booleanOr(raw.keepScreenAwake, DEFAULT_SETTINGS.keepScreenAwake),
  };
}

function sanitizeCalcInputs(raw: unknown, fallback: CalcInputs): CalcInputs {
  if (!isRecord(raw)) {
    return { ...fallback };
  }

  return {
    water: positiveFiniteOr(raw.water, fallback.water),
    coffee: positiveFiniteOr(raw.coffee, fallback.coffee),
    ratio: positiveFiniteOr(raw.ratio, fallback.ratio),
  };
}

function sanitizeCustomInputs(raw: unknown, fallback: CustomInputsState): CustomInputsState {
  return sanitizeCalcInputs(raw, fallback);
}

function sanitizeTimerSelection(raw: unknown): TimerSelectionState {
  if (!isRecord(raw)) {
    return {
      mode: "preset",
      presetSeconds: 240,
      customMinutes: 4,
      customSeconds: 0,
    };
  }

  const mode = raw.mode === "custom" ? "custom" : "preset";
  const presetSeconds =
    typeof raw.presetSeconds === "number" && isTimerPresetSeconds(raw.presetSeconds)
      ? raw.presetSeconds
      : 240;

  return {
    mode,
    presetSeconds,
    customMinutes: integerInRangeOr(raw.customMinutes, 0, MAX_CUSTOM_MINUTES, 4),
    customSeconds: integerInRangeOr(raw.customSeconds, 0, MAX_CUSTOM_SECONDS, 0),
  };
}

function sanitizeTimerState(raw: unknown, selectionDurationMs: number): TimerState {
  if (!isRecord(raw) || !isTimerStatus(raw.status)) {
    return createInitialTimerState(selectionDurationMs);
  }

  const durationMs =
    typeof raw.durationMs === "number" && Number.isFinite(raw.durationMs) && raw.durationMs >= 0
      ? Math.round(raw.durationMs)
      : selectionDurationMs;

  if (raw.status === "running") {
    if (
      typeof raw.deadlineMs !== "number" ||
      !Number.isFinite(raw.deadlineMs) ||
      durationMs <= 0
    ) {
      return createInitialTimerState(selectionDurationMs);
    }

    const remainingMs =
      typeof raw.remainingMs === "number" && Number.isFinite(raw.remainingMs)
        ? Math.max(0, Math.min(durationMs, Math.round(raw.remainingMs)))
        : durationMs;

    return {
      status: "running",
      durationMs,
      remainingMs,
      deadlineMs: raw.deadlineMs,
      lastClockMs:
        typeof raw.lastClockMs === "number" && Number.isFinite(raw.lastClockMs)
          ? raw.lastClockMs
          : null,
      alarmStartedAtMs: null,
    };
  }

  if (raw.status === "paused") {
    const remainingMs = finiteNumberOr(raw.remainingMs, durationMs);
    if (remainingMs <= 0 || durationMs <= 0) {
      return createInitialTimerState(selectionDurationMs);
    }

    return {
      status: "paused",
      durationMs,
      remainingMs: Math.min(durationMs, Math.round(remainingMs)),
      deadlineMs: null,
      lastClockMs: null,
      alarmStartedAtMs: null,
    };
  }

  if (raw.status === "alarm") {
    return {
      status: "alarm",
      durationMs,
      remainingMs: 0,
      deadlineMs: null,
      lastClockMs: null,
      alarmStartedAtMs:
        typeof raw.alarmStartedAtMs === "number" && Number.isFinite(raw.alarmStartedAtMs)
          ? raw.alarmStartedAtMs
          : null,
    };
  }

  if (raw.status === "completed") {
    return {
      status: "completed",
      durationMs,
      remainingMs: 0,
      deadlineMs: null,
      lastClockMs: null,
      alarmStartedAtMs: null,
    };
  }

  return createInitialTimerState(durationMs);
}

function sanitizeStopwatchState(raw: unknown): StopwatchState {
  if (!isRecord(raw) || !isStopwatchStatus(raw.status)) {
    return createInitialStopwatchState();
  }

  const accumulatedMs =
    typeof raw.accumulatedMs === "number" &&
    Number.isFinite(raw.accumulatedMs) &&
    raw.accumulatedMs >= 0
      ? Math.round(raw.accumulatedMs)
      : 0;

  if (raw.status === "running") {
    if (typeof raw.startedAtMs !== "number" || !Number.isFinite(raw.startedAtMs)) {
      return createInitialStopwatchState();
    }
    return {
      status: "running",
      accumulatedMs,
      startedAtMs: raw.startedAtMs,
      lastClockMs:
        typeof raw.lastClockMs === "number" && Number.isFinite(raw.lastClockMs)
          ? raw.lastClockMs
          : null,
    };
  }

  if (raw.status === "paused") {
    return {
      status: "paused",
      accumulatedMs,
      startedAtMs: null,
      lastClockMs: null,
    };
  }

  return createInitialStopwatchState();
}

export function serializePersistedState(snapshot: SessionSnapshot): string {
  const payload: PersistedStateV1 = {
    version: SCHEMA_VERSION,
    snapshot,
  };
  return JSON.stringify(payload);
}

export function parsePersistedState(raw: string | null): SessionSnapshot | null {
  if (!raw) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || parsed.version !== SCHEMA_VERSION || !isRecord(parsed.snapshot)) {
    return null;
  }

  const rawSnap = parsed.snapshot;
  const settings = sanitizeSettings(rawSnap.settings);
  const calcMode: CalcMode = isCalcMode(rawSnap.calcMode)
    ? rawSnap.calcMode
    : DEFAULT_CALC_MODE;
  const calcInputs = sanitizeCalcInputs(rawSnap.calcInputs, DEFAULT_CALC_INPUTS);
  const customInputs = sanitizeCustomInputs(rawSnap.customInputs, calcInputs);
  const timerSelection = sanitizeTimerSelection(rawSnap.timerSelection);
  const selectionDurationMs = resolveDurationFromSelection(timerSelection);
  const timer = sanitizeTimerState(rawSnap.timer, selectionDurationMs);
  const stopwatch = sanitizeStopwatchState(rawSnap.stopwatch);
  const activeTimeTab = isTimeTab(rawSnap.activeTimeTab) ? rawSnap.activeTimeTab : "timer";

  return {
    settings,
    calcMode,
    calcInputs,
    customInputs,
    timerSelection,
    timer,
    stopwatch,
    activeTimeTab,
  };
}

export function migrateLegacyState(rawLegacy: string | null): SessionSnapshot | null {
  if (!rawLegacy) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawLegacy);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  const base = createDefaultSessionSnapshot();
  const mode = isCalcMode(parsed.mode) ? parsed.mode : base.calcMode;
  const water = coercePositiveNumber(parsed.water) ?? base.calcInputs.water;
  const coffee = coercePositiveNumber(parsed.coffee) ?? base.calcInputs.coffee;
  const ratio = coercePositiveNumber(parsed.ratio) ?? base.calcInputs.ratio;
  const theme = parsed.theme === "dark" ? "dark" : "light";

  return {
    ...base,
    settings: {
      ...base.settings,
      theme,
    },
    calcMode: mode,
    calcInputs: { water, coffee, ratio },
    customInputs: { water, coffee, ratio },
  };
}
