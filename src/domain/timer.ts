export type TimerStatus = "idle" | "running" | "paused" | "completed" | "alarm";

export interface TimerState {
  status: TimerStatus;
  durationMs: number;
  remainingMs: number;
  deadlineMs: number | null;
  lastClockMs: number | null;
  alarmStartedAtMs: number | null;
}

export const DEFAULT_TIMER_DURATION_MS = 240_000;
export const MAX_CUSTOM_MINUTES = 999;
export const MAX_CUSTOM_SECONDS = 59;

export function isTimerStatus(value: unknown): value is TimerStatus {
  return (
    value === "idle" ||
    value === "running" ||
    value === "paused" ||
    value === "completed" ||
    value === "alarm"
  );
}

export function isTimerActive(state: TimerState): boolean {
  return state.status === "running" || state.status === "paused" || state.status === "alarm";
}

export function createInitialTimerState(durationMs = DEFAULT_TIMER_DURATION_MS): TimerState {
  const validDuration =
    Number.isFinite(durationMs) && durationMs > 0 ? Math.round(durationMs) : 0;
  return {
    status: "idle",
    durationMs: validDuration,
    remainingMs: validDuration,
    deadlineMs: null,
    lastClockMs: null,
    alarmStartedAtMs: null,
  };
}

export function computeCustomDurationMs(minutes: number, seconds: number): number {
  if (
    !Number.isInteger(minutes) ||
    !Number.isInteger(seconds) ||
    minutes < 0 ||
    minutes > MAX_CUSTOM_MINUTES ||
    seconds < 0 ||
    seconds > MAX_CUSTOM_SECONDS
  ) {
    return 0;
  }

  return (minutes * 60 + seconds) * 1000;
}

export function setTimerDuration(state: TimerState, durationMs: number): TimerState {
  if (state.status !== "idle" && state.status !== "completed") {
    return state;
  }

  const normalized = Number.isFinite(durationMs) && durationMs > 0 ? Math.round(durationMs) : 0;
  return {
    status: "idle",
    durationMs: normalized,
    remainingMs: normalized,
    deadlineMs: null,
    lastClockMs: null,
    alarmStartedAtMs: null,
  };
}

export function reconcileTimer(state: TimerState, nowMs: number): TimerState {
  if (state.status !== "running" || state.deadlineMs === null) {
    return state;
  }

  let effectiveDeadline = state.deadlineMs;
  if (state.lastClockMs !== null && nowMs < state.lastClockMs) {
    const backwardJumpMs = state.lastClockMs - nowMs;
    effectiveDeadline = state.deadlineMs - backwardJumpMs;
  }

  const remaining = effectiveDeadline - nowMs;
  if (remaining <= 0) {
    return {
      ...state,
      status: "alarm",
      remainingMs: 0,
      deadlineMs: null,
      lastClockMs: null,
      alarmStartedAtMs: effectiveDeadline,
    };
  }

  return {
    ...state,
    remainingMs: Math.min(state.durationMs, remaining),
    deadlineMs: effectiveDeadline,
    lastClockMs: nowMs,
  };
}

export function startOrResumeTimer(state: TimerState, nowMs: number): TimerState {
  if (state.status === "running" || state.status === "alarm" || state.durationMs <= 0) {
    return state;
  }

  const nextRemaining =
    state.status === "paused" && state.remainingMs > 0 ? state.remainingMs : state.durationMs;

  return {
    status: "running",
    durationMs: state.durationMs,
    remainingMs: nextRemaining,
    deadlineMs: nowMs + nextRemaining,
    lastClockMs: nowMs,
    alarmStartedAtMs: null,
  };
}

export function pauseTimer(state: TimerState, nowMs: number): TimerState {
  if (state.status !== "running") {
    return state;
  }

  const reconciled = reconcileTimer(state, nowMs);
  if (reconciled.status === "alarm") {
    return reconciled;
  }

  return {
    ...reconciled,
    status: "paused",
    deadlineMs: null,
    lastClockMs: null,
  };
}

export function stopTimerAlarm(state: TimerState): TimerState {
  if (state.status !== "alarm") {
    return state;
  }

  return {
    ...state,
    status: "completed",
    remainingMs: 0,
    deadlineMs: null,
    lastClockMs: null,
    alarmStartedAtMs: null,
  };
}

export function resetTimer(state: TimerState): TimerState {
  if (state.status === "alarm") {
    return state;
  }

  return {
    status: "idle",
    durationMs: state.durationMs,
    remainingMs: state.durationMs,
    deadlineMs: null,
    lastClockMs: null,
    alarmStartedAtMs: null,
  };
}

export function formatClockText(ms: number, countUp = false): string {
  const safeMs = Number.isFinite(ms) ? ms : 0;
  const totalSeconds = Math.max(
    0,
    countUp ? Math.floor(safeMs / 1000) : Math.ceil(safeMs / 1000),
  );
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
