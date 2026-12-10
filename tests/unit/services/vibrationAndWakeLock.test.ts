import { afterEach, describe, expect, it, vi } from "vitest";
import { VibrationService } from "../../../src/services/vibrationService";
import {
  WakeLockService,
  type WakeLockSentinelLike,
} from "../../../src/services/wakeLockService";

describe("VibrationService", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("handles unsupported vibration safely", () => {
    const unsupported = new VibrationService(null);
    expect(unsupported.isSupported()).toBe(false);
    expect(unsupported.vibrateOnce()).toBe(false);
    expect(unsupported.startAlarmVibration()).toBe(false);
    unsupported.stopVibration();
  });

  it("repeats alarm vibration until stopped", () => {
    vi.useFakeTimers();
    const vibrateFn = vi.fn(() => true);
    const service = new VibrationService(vibrateFn);

    expect(service.isSupported()).toBe(true);
    expect(service.startAlarmVibration(1000)).toBe(true);
    expect(vibrateFn).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(2100);
    expect(vibrateFn).toHaveBeenCalledTimes(3);

    service.stopVibration();
    expect(vibrateFn).toHaveBeenLastCalledWith(0);
  });
});

describe("WakeLockService", () => {
  it("acquires when visible and needed, handles release and errors", async () => {
    let releaseListener: (() => void) | undefined;
    const sentinelRelease = vi.fn(async () => undefined);
    const sentinel: WakeLockSentinelLike = {
      release: sentinelRelease,
      addEventListener: (_type, fn) => {
        releaseListener = fn;
      },
    };
    const request = vi.fn(async () => sentinel);
    let visible = false;

    const service = new WakeLockService(
      () => ({ wakeLock: { request } }),
      () => visible,
    );

    // Not visible -> does not request
    await service.sync(true);
    expect(request).not.toHaveBeenCalled();

    visible = true;
    await service.sync(true);
    expect(request).toHaveBeenCalledTimes(1);
    expect(service.isActive()).toBe(true);

    // Calling sync(true) while already active does not duplicate
    await service.sync(true);
    expect(request).toHaveBeenCalledTimes(1);

    // External release clears state
    releaseListener?.();
    expect(service.isActive()).toBe(false);

    // Re-acquire then explicitly release via sync(false)
    await service.sync(true);
    expect(service.isActive()).toBe(true);
    await service.sync(false);
    expect(sentinelRelease).toHaveBeenCalledTimes(1);
    expect(service.isActive()).toBe(false);
  });

  it("handles missing or failing wakeLock API safely", async () => {
    const failing = new WakeLockService(
      () => ({
        wakeLock: {
          request: async () => {
            throw new Error("NotAllowedError");
          },
        },
      }),
      () => true,
    );
    await failing.sync(true);
    expect(failing.isActive()).toBe(false);
    await failing.release();
  });
});
