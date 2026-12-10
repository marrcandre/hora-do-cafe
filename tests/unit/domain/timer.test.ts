import { describe, expect, it } from "vitest";
import {
  computeCustomDurationMs,
  createInitialTimerState,
  DEFAULT_TIMER_DURATION_MS,
  formatClockText,
  isTimerActive,
  isTimerStatus,
  pauseTimer,
  reconcileTimer,
  resetTimer,
  setTimerDuration,
  startOrResumeTimer,
  stopTimerAlarm,
} from "../../../src/domain/timer";

describe("timer state machine", () => {
  it("validates status and creates initial state safely", () => {
    expect(isTimerStatus("idle")).toBe(true);
    expect(isTimerStatus("alarm")).toBe(true);
    expect(isTimerStatus("unknown")).toBe(false);

    const defaultTimer = createInitialTimerState();
    expect(defaultTimer.durationMs).toBe(DEFAULT_TIMER_DURATION_MS);
    expect(defaultTimer.status).toBe("idle");
    expect(isTimerActive(defaultTimer)).toBe(false);

    const invalidTimer = createInitialTimerState(-10);
    expect(invalidTimer.durationMs).toBe(0);
  });

  it("computes custom duration with bounds validation", () => {
    expect(computeCustomDurationMs(4, 30)).toBe(270_000);
    expect(computeCustomDurationMs(0, 0)).toBe(0);
    expect(computeCustomDurationMs(999, 59)).toBe((999 * 60 + 59) * 1000);
    expect(computeCustomDurationMs(-1, 0)).toBe(0);
    expect(computeCustomDurationMs(1000, 0)).toBe(0);
    expect(computeCustomDurationMs(1, 60)).toBe(0);
    expect(computeCustomDurationMs(1.5, 0)).toBe(0);
  });

  it("runs, pauses, resumes, finishes in alarm, stops alarm, and resets", () => {
    const initial = createInitialTimerState(60_000);
    const started = startOrResumeTimer(initial, 1_000);
    expect(started.status).toBe("running");
    expect(started.deadlineMs).toBe(61_000);
    expect(isTimerActive(started)).toBe(true);

    // Calling start while already running has no effect
    expect(startOrResumeTimer(started, 2_000)).toEqual(started);

    const ticked = reconcileTimer(started, 21_000);
    expect(ticked.remainingMs).toBe(40_000);

    const paused = pauseTimer(ticked, 26_000);
    expect(paused.status).toBe("paused");
    expect(paused.remainingMs).toBe(35_000);
    expect(isTimerActive(paused)).toBe(true);

    // Pausing when not running has no effect
    expect(pauseTimer(paused, 30_000)).toEqual(paused);

    const resumed = startOrResumeTimer(paused, 50_000);
    expect(resumed.status).toBe("running");
    expect(resumed.deadlineMs).toBe(85_000);

    // Pause right at or past deadline transitions to alarm instead of pausing
    const expiredOnPause = pauseTimer(resumed, 86_000);
    expect(expiredOnPause.status).toBe("alarm");
    expect(expiredOnPause.remainingMs).toBe(0);
    expect(expiredOnPause.alarmStartedAtMs).toBe(85_000);

    // Cannot start or reset directly while alarm is active
    expect(startOrResumeTimer(expiredOnPause, 90_000)).toEqual(expiredOnPause);
    expect(resetTimer(expiredOnPause)).toEqual(expiredOnPause);

    const stoppedAlarm = stopTimerAlarm(expiredOnPause);
    expect(stoppedAlarm.status).toBe("completed");
    expect(stopTimerAlarm(stoppedAlarm)).toEqual(stoppedAlarm);

    // Restart from completed uses full duration
    const restarted = startOrResumeTimer(stoppedAlarm, 100_000);
    expect(restarted.status).toBe("running");
    expect(restarted.remainingMs).toBe(60_000);
    expect(restarted.deadlineMs).toBe(160_000);

    const pausedAgain = pauseTimer(restarted, 110_000);
    const reset = resetTimer(pausedAgain);
    expect(reset.status).toBe("idle");
    expect(reset.remainingMs).toBe(60_000);
  });

  it("refuses duration changes while running, paused, or in alarm", () => {
    const initial = createInitialTimerState(60_000);
    const updatedIdle = setTimerDuration(initial, 120_000);
    expect(updatedIdle.durationMs).toBe(120_000);

    const invalidDuration = setTimerDuration(initial, 0);
    expect(invalidDuration.durationMs).toBe(0);
    expect(startOrResumeTimer(invalidDuration, 1_000)).toEqual(invalidDuration);

    const running = startOrResumeTimer(updatedIdle, 1_000);
    expect(setTimerDuration(running, 30_000)).toEqual(running);

    const paused = pauseTimer(running, 10_000);
    expect(setTimerDuration(paused, 30_000)).toEqual(paused);

    const alarm = reconcileTimer(running, 130_000);
    expect(setTimerDuration(alarm, 30_000)).toEqual(alarm);

    const completed = stopTimerAlarm(alarm);
    const afterCompleted = setTimerDuration(completed, 180_000);
    expect(afterCompleted.status).toBe("idle");
    expect(afterCompleted.durationMs).toBe(180_000);
  });

  it("handles backward system clock jumps without expanding remaining time", () => {
    const started = startOrResumeTimer(createInitialTimerState(60_000), 100_000);
    const at20s = reconcileTimer(started, 120_000);
    expect(at20s.remainingMs).toBe(40_000);

    // System clock jumps backward by 50s (120_000 -> 70_000)
    const afterBackJump = reconcileTimer(at20s, 70_000);
    expect(afterBackJump.status).toBe("running");
    expect(afterBackJump.remainingMs).toBe(40_000);
    expect(afterBackJump.deadlineMs).toBe(110_000);

    // Reconcile when not running returns state unchanged
    expect(reconcileTimer(createInitialTimerState(), 1_000).status).toBe("idle");
  });

  it("counts a forward wall-clock jump as elapsed time without guessing its cause", () => {
    const started = startOrResumeTimer(createInitialTimerState(60_000), 100_000);
    const after20Seconds = reconcileTimer(started, 120_000);
    const afterForwardJump = reconcileTimer(after20Seconds, 160_000);

    expect(afterForwardJump.status).toBe("alarm");
    expect(afterForwardJump.alarmStartedAtMs).toBe(160_000);
  });

  it("formats countdown and count-up clock strings accurately", () => {
    expect(formatClockText(240_000)).toBe("04:00");
    expect(formatClockText(239_001)).toBe("04:00");
    expect(formatClockText(900)).toBe("00:01");
    expect(formatClockText(0)).toBe("00:00");
    expect(formatClockText(-500)).toBe("00:00");
    expect(formatClockText(Number.NaN)).toBe("00:00");

    expect(formatClockText(900, true)).toBe("00:00");
    expect(formatClockText(1_000, true)).toBe("00:01");
    expect(formatClockText(600_000, true)).toBe("10:00");
  });
});
