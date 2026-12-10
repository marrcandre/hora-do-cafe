export type StopwatchStatus = "idle" | "running" | "paused";

export interface StopwatchState {
  status: StopwatchStatus;
  accumulatedMs: number;
  startedAtMs: number | null;
  lastClockMs: number | null;
}

export function isStopwatchStatus(value: unknown): value is StopwatchStatus {
  return value === "idle" || value === "running" || value === "paused";
}

export function isStopwatchActive(state: StopwatchState): boolean {
  return state.status === "running" || state.status === "paused";
}

export function createInitialStopwatchState(): StopwatchState {
  return {
    status: "idle",
    accumulatedMs: 0,
    startedAtMs: null,
    lastClockMs: null,
  };
}

export function reconcileStopwatch(state: StopwatchState, nowMs: number): StopwatchState {
  if (state.status !== "running" || state.startedAtMs === null) {
    return state;
  }

  if (state.lastClockMs !== null && nowMs < state.lastClockMs) {
    const progressBeforeJump = Math.max(0, state.lastClockMs - state.startedAtMs);
    return {
      status: "running",
      accumulatedMs: state.accumulatedMs + progressBeforeJump,
      startedAtMs: nowMs,
      lastClockMs: nowMs,
    };
  }

  return {
    ...state,
    lastClockMs: nowMs,
  };
}

export function getStopwatchElapsedMs(state: StopwatchState, nowMs: number): number {
  if (state.status !== "running" || state.startedAtMs === null) {
    return state.accumulatedMs;
  }

  const effectiveStart =
    state.lastClockMs !== null && nowMs < state.lastClockMs ? nowMs : state.startedAtMs;
  const base =
    state.lastClockMs !== null && nowMs < state.lastClockMs
      ? state.accumulatedMs + Math.max(0, state.lastClockMs - state.startedAtMs)
      : state.accumulatedMs;

  return base + Math.max(0, nowMs - effectiveStart);
}

export function startOrResumeStopwatch(state: StopwatchState, nowMs: number): StopwatchState {
  if (state.status === "running") {
    return state;
  }

  return {
    status: "running",
    accumulatedMs: state.accumulatedMs,
    startedAtMs: nowMs,
    lastClockMs: nowMs,
  };
}

export function pauseStopwatch(state: StopwatchState, nowMs: number): StopwatchState {
  if (state.status !== "running") {
    return state;
  }

  const elapsed = getStopwatchElapsedMs(state, nowMs);
  return {
    status: "paused",
    accumulatedMs: elapsed,
    startedAtMs: null,
    lastClockMs: null,
  };
}

export function resetStopwatch(): StopwatchState {
  return createInitialStopwatchState();
}
