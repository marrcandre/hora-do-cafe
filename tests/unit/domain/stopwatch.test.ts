import { describe, expect, it } from "vitest";
import {
  createInitialStopwatchState,
  getStopwatchElapsedMs,
  isStopwatchActive,
  isStopwatchStatus,
  pauseStopwatch,
  reconcileStopwatch,
  resetStopwatch,
  startOrResumeStopwatch,
} from "../../../src/domain/stopwatch";

describe("stopwatch state machine", () => {
  it("validates status and transitions cleanly", () => {
    expect(isStopwatchStatus("idle")).toBe(true);
    expect(isStopwatchStatus("running")).toBe(true);
    expect(isStopwatchStatus("paused")).toBe(true);
    expect(isStopwatchStatus("alarm")).toBe(false);

    const initial = createInitialStopwatchState();
    expect(isStopwatchActive(initial)).toBe(false);
    expect(getStopwatchElapsedMs(initial, 5_000)).toBe(0);
    expect(pauseStopwatch(initial, 5_000)).toEqual(initial);
    expect(reconcileStopwatch(initial, 5_000)).toEqual(initial);

    const running = startOrResumeStopwatch(initial, 1_000);
    expect(isStopwatchActive(running)).toBe(true);
    expect(startOrResumeStopwatch(running, 2_000)).toEqual(running);
    expect(getStopwatchElapsedMs(running, 11_500)).toBe(10_500);

    const reconciled = reconcileStopwatch(running, 11_500);
    expect(reconciled.lastClockMs).toBe(11_500);

    const paused = pauseStopwatch(reconciled, 15_000);
    expect(paused.status).toBe("paused");
    expect(paused.accumulatedMs).toBe(14_000);
    expect(isStopwatchActive(paused)).toBe(true);
    expect(getStopwatchElapsedMs(paused, 99_000)).toBe(14_000);

    const resumed = startOrResumeStopwatch(paused, 20_000);
    expect(getStopwatchElapsedMs(resumed, 26_000)).toBe(20_000);

    const reset = resetStopwatch();
    expect(reset).toEqual(initial);
  });

  it("never moves backward on negative system clock jumps", () => {
    const running = startOrResumeStopwatch(createInitialStopwatchState(), 100_000);
    const ticked = reconcileStopwatch(running, 125_000);

    // Clock jumps back from 125_000 to 50_000
    expect(getStopwatchElapsedMs(ticked, 50_000)).toBe(25_000);

    const reconciledBack = reconcileStopwatch(ticked, 50_000);
    expect(reconciledBack.accumulatedMs).toBe(25_000);
    expect(reconciledBack.startedAtMs).toBe(50_000);
    expect(getStopwatchElapsedMs(reconciledBack, 55_000)).toBe(30_000);
  });

  it("counts a forward wall-clock jump as elapsed time without guessing its cause", () => {
    const started = startOrResumeStopwatch(createInitialStopwatchState(), 100_000);
    const afterJump = reconcileStopwatch(started, 160_000);

    expect(getStopwatchElapsedMs(afterJump, 160_000)).toBe(60_000);
  });
});
