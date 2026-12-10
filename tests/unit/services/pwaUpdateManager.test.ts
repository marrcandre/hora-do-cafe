import { describe, expect, it, vi } from "vitest";
import { reactive } from "vue";
import {
  createPwaUpdateManager,
  type PwaRegistrationOptions,
} from "../../../src/services/pwaUpdateManager";
import type { TimerStatus } from "../../../src/domain/timer";
import type { StopwatchStatus } from "../../../src/domain/stopwatch";

describe("PWA update manager", () => {
  it("does not apply a waiting update until every count is inactive", async () => {
    let options: PwaRegistrationOptions | undefined;
    const update = vi.fn(async () => {});
    const registerMock = vi.fn((received: PwaRegistrationOptions) => {
      options = received;
      return update;
    });
    const statuses = reactive<{ timer: TimerStatus; stopwatch: StopwatchStatus }>({
      timer: "running",
      stopwatch: "paused",
    });
    const manager = createPwaUpdateManager(registerMock, () => statuses);
    options?.onNeedRefresh();

    expect(manager.canApplyUpdate.value).toBe(false);
    expect(await manager.applyUpdate()).toBe(false);
    expect(update).not.toHaveBeenCalled();

    statuses.timer = "completed";
    statuses.stopwatch = "idle";
    expect(manager.canApplyUpdate.value).toBe(true);
    expect(await manager.applyUpdate()).toBe(true);
    expect(update).toHaveBeenCalledWith(true);
  });

  it("shows a dismissed update again when the active count becomes safe to interrupt", () => {
    let options: PwaRegistrationOptions | undefined;
    const statuses = reactive<{ timer: TimerStatus; stopwatch: StopwatchStatus }>({
      timer: "running",
      stopwatch: "idle",
    });
    const manager = createPwaUpdateManager(
      (received) => {
        options = received;
        return async () => {};
      },
      () => statuses,
    );
    options?.onNeedRefresh();

    expect(manager.isVisible.value).toBe(true);
    manager.dismiss();
    expect(manager.isVisible.value).toBe(false);
    expect(manager.needRefresh.value).toBe(true);

    statuses.timer = "idle";
    expect(manager.canApplyUpdate.value).toBe(true);
    expect(manager.isVisible.value).toBe(true);
  });

  it("announces offline readiness and contains update errors", async () => {
    let options: PwaRegistrationOptions | undefined;
    const update = vi.fn(async () => {
      throw new Error("service worker unavailable");
    });
    const registerMock = vi.fn((received: PwaRegistrationOptions) => {
      options = received;
      return update;
    });
    const manager = createPwaUpdateManager(registerMock, () => ({
      timer: "idle",
      stopwatch: "idle",
    }));
    options?.onOfflineReady();
    expect(manager.offlineReady.value).toBe(true);

    options?.onNeedRefresh();
    expect(await manager.applyUpdate()).toBe(false);
    expect(manager.updateError.value).toBe(true);
  });
});
