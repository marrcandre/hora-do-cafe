import type { TimerStatus } from "./timer";
import type { StopwatchStatus } from "./stopwatch";

const TIMER_UPDATE_BLOCKING_STATUSES = new Set<TimerStatus>(["running", "paused", "alarm"]);
const STOPWATCH_UPDATE_BLOCKING_STATUSES = new Set<StopwatchStatus>(["running", "paused"]);

export function canApplyUpdate(
  timerStatus: TimerStatus,
  stopwatchStatus: StopwatchStatus,
): boolean {
  return (
    !TIMER_UPDATE_BLOCKING_STATUSES.has(timerStatus) &&
    !STOPWATCH_UPDATE_BLOCKING_STATUSES.has(stopwatchStatus)
  );
}
