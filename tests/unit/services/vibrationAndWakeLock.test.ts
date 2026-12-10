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

  it("releases a request that resolves after the keep-awake demand ends", async () => {
    let resolveRequest: ((sentinel: WakeLockSentinelLike) => void) | undefined;
    const sentinelRelease = vi.fn(async () => undefined);
    const sentinel: WakeLockSentinelLike = {
      release: sentinelRelease,
      addEventListener: () => undefined,
    };
    const request = vi.fn(
      () =>
        new Promise<WakeLockSentinelLike>((resolve) => {
          resolveRequest = resolve;
        }),
    );
    const service = new WakeLockService(
      () => ({ wakeLock: { request } }),
      () => true,
    );

    const pendingRequest = service.sync(true);
    expect(request).toHaveBeenCalledTimes(1);

    await service.sync(false);
    resolveRequest?.(sentinel);
    await pendingRequest;

    expect(sentinelRelease).toHaveBeenCalledOnce();
    expect(service.isActive()).toBe(false);
  });

  it("releases stale requests after rapid demand and visibility changes", async () => {
    let visible = true;
    const resolvers: Array<(sentinel: WakeLockSentinelLike) => void> = [];
    const releases = [vi.fn(async () => undefined), vi.fn(async () => undefined)];
    const sentinels = releases.map((release): WakeLockSentinelLike => ({
      release,
      addEventListener: () => undefined,
    }));
    const service = new WakeLockService(
      () => ({
        wakeLock: {
          request: () =>
            new Promise<WakeLockSentinelLike>((resolve) => {
              resolvers.push(resolve);
            }),
        },
      }),
      () => visible,
    );

    const firstRequest = service.sync(true);
    await service.sync(false);
    const secondRequest = service.sync(true);
    resolvers[0]?.(sentinels[0]!);
    await firstRequest;
    expect(releases[0]).toHaveBeenCalledOnce();
    expect(service.isActive()).toBe(false);

    visible = false;
    resolvers[1]?.(sentinels[1]!);
    await secondRequest;
    expect(releases[1]).toHaveBeenCalledOnce();
    expect(service.isActive()).toBe(false);
  });

  it("backs off after a rejected request instead of retrying on every UI tick", async () => {
    let nowMs = 0;
    const request = vi.fn(async () => {
      throw new Error("NotAllowedError");
    });
    const service = new WakeLockService(
      () => ({ wakeLock: { request } }),
      () => true,
      () => nowMs,
    );

    await service.sync(true);
    await service.sync(true);
    expect(request).toHaveBeenCalledOnce();

    nowMs = 5_000;
    await service.sync(true);
    expect(request).toHaveBeenCalledTimes(2);
  });
});
