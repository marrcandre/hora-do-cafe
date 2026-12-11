import { describe, expect, it } from "vitest";
import { canApplyUpdate } from "../../../src/domain/updatePolicy";

describe("PWA update policy", () => {
  it.each(["running", "paused", "alarm"] as const)(
    "holds a timer update while timer status is %s",
    (timerStatus) => {
      expect(canApplyUpdate(timerStatus, "idle")).toBe(false);
    },
  );

  it.each(["running", "paused"] as const)(
    "holds a timer update while stopwatch status is %s",
    (stopwatchStatus) => {
      expect(canApplyUpdate("completed", stopwatchStatus)).toBe(false);
    },
  );

  it.each(["idle", "completed"] as const)(
    "allows an update with timer status %s and an idle stopwatch",
    (timerStatus) => {
      expect(canApplyUpdate(timerStatus, "idle")).toBe(true);
    },
  );
});
