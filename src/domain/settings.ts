import {
  DEFAULT_CALC_INPUTS,
  DEFAULT_CALC_MODE,
  isPositiveFinite,
  type CalcInputs,
  type CalcMode,
} from "./calculator";
import { isTimerPresetSeconds } from "./presets";
import { createInitialStopwatchState, type StopwatchState } from "./stopwatch";
import {
  computeCustomDurationMs,
  createInitialTimerState,
  DEFAULT_TIMER_DURATION_MS,
  isTimerActive,
  MAX_CUSTOM_MINUTES,
  MAX_CUSTOM_SECONDS,
  type TimerState,
} from "./timer";

export type ThemePreference = "system" | "light" | "dark";
export type TimeTab = "timer" | "chrono";

export interface AppSettings {
  theme: ThemePreference;
  defaultRatio: number;
  defaultTimerDurationMs: number;
  restoreLastValues: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  keepScreenAwake: boolean;
}

export interface TimerSelectionState {
  mode: "preset" | "custom";
  presetSeconds: number;
  customMinutes: number;
  customSeconds: number;
}

export interface CustomInputsState {
  water: number;
  coffee: number;
  ratio: number;
}

export interface SessionSnapshot {
  settings: AppSettings;
  calcMode: CalcMode;
  calcInputs: CalcInputs;
  customInputs: CustomInputsState;
  timerSelection: TimerSelectionState;
  timer: TimerState;
  stopwatch: StopwatchState;
  activeTimeTab: TimeTab;
}

export const DEFAULT_SETTINGS: Readonly<AppSettings> = {
  theme: "light",
  defaultRatio: DEFAULT_CALC_INPUTS.ratio,
  defaultTimerDurationMs: DEFAULT_TIMER_DURATION_MS,
  restoreLastValues: true,
  soundEnabled: true,
  vibrationEnabled: true,
  keepScreenAwake: true,
};

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

export function isTimeTab(value: unknown): value is TimeTab {
  return value === "timer" || value === "chrono";
}

export function buildTimerSelectionFromDuration(durationMs: number): TimerSelectionState {
  const totalSeconds = Math.max(1, Math.round(durationMs / 1000));
  if (isTimerPresetSeconds(totalSeconds)) {
    return {
      mode: "preset",
      presetSeconds: totalSeconds,
      customMinutes: Math.floor(totalSeconds / 60),
      customSeconds: totalSeconds % 60,
    };
  }

  const minutes = Math.min(MAX_CUSTOM_MINUTES, Math.floor(totalSeconds / 60));
  const seconds = Math.min(MAX_CUSTOM_SECONDS, totalSeconds % 60);
  return {
    mode: "custom",
    presetSeconds: 240,
    customMinutes: minutes,
    customSeconds: seconds,
  };
}

export function resolveDurationFromSelection(selection: TimerSelectionState): number {
  if (selection.mode === "preset") {
    return isTimerPresetSeconds(selection.presetSeconds) ? selection.presetSeconds * 1000 : 0;
  }

  return computeCustomDurationMs(selection.customMinutes, selection.customSeconds);
}

export function createDefaultSessionSnapshot(
  settings: AppSettings = { ...DEFAULT_SETTINGS },
): SessionSnapshot {
  const safeRatio = isPositiveFinite(settings.defaultRatio)
    ? settings.defaultRatio
    : DEFAULT_CALC_INPUTS.ratio;
  const safeDuration =
    Number.isFinite(settings.defaultTimerDurationMs) && settings.defaultTimerDurationMs > 0
      ? Math.round(settings.defaultTimerDurationMs)
      : DEFAULT_TIMER_DURATION_MS;

  const timerSelection = buildTimerSelectionFromDuration(safeDuration);

  return {
    settings: { ...settings, defaultRatio: safeRatio, defaultTimerDurationMs: safeDuration },
    calcMode: DEFAULT_CALC_MODE,
    calcInputs: {
      water: DEFAULT_CALC_INPUTS.water,
      coffee: DEFAULT_CALC_INPUTS.coffee,
      ratio: safeRatio,
    },
    customInputs: {
      water: DEFAULT_CALC_INPUTS.water,
      coffee: DEFAULT_CALC_INPUTS.coffee,
      ratio: safeRatio,
    },
    timerSelection,
    timer: createInitialTimerState(safeDuration),
    stopwatch: createInitialStopwatchState(),
    activeTimeTab: "timer",
  };
}

export function resolveInitialSessionState(persisted: SessionSnapshot | null): SessionSnapshot {
  if (!persisted) {
    return createDefaultSessionSnapshot();
  }

  if (persisted.settings.restoreLastValues) {
    return persisted;
  }

  const defaults = createDefaultSessionSnapshot(persisted.settings);
  const timerWasActive = isTimerActive(persisted.timer);

  return {
    ...defaults,
    timerSelection: timerWasActive ? persisted.timerSelection : defaults.timerSelection,
    timer: timerWasActive ? persisted.timer : defaults.timer,
    stopwatch:
      persisted.stopwatch.status === "running" || persisted.stopwatch.status === "paused"
        ? persisted.stopwatch
        : defaults.stopwatch,
    activeTimeTab: persisted.activeTimeTab,
  };
}
