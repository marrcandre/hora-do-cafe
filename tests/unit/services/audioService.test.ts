import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioService } from "../../../src/services/audioService";

function createFakeAudioContext(initialState: AudioContextState = "running") {
  const stop = vi.fn();
  const disconnect = vi.fn();
  const start = vi.fn();
  const connect = vi.fn();
  const ctx = {
    state: initialState,
    destination: {},
    resume: vi.fn(async () => {
      ctx.state = "running";
    }),
    createOscillator: vi.fn(() => ({
      type: "sine",
      frequency: { value: 440 },
      connect,
      start,
      stop,
      disconnect,
    })),
    createGain: vi.fn(() => ({
      gain: { value: 1 },
      connect,
      disconnect,
    })),
  };
  return { ctx, stop, disconnect, start };
}

describe("AudioService", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("handles missing or blocked AudioContext gracefully", async () => {
    const unavailable = new AudioService(() => null);
    expect(await unavailable.unlock()).toBe(false);
    expect(await unavailable.startAlarm()).toEqual({ playing: false, blocked: true });
    expect(await unavailable.playTestTone()).toBe(false);

    const blockedCtx = createFakeAudioContext("suspended");
    blockedCtx.ctx.resume = vi.fn(async () => {
      // Remains suspended (autoplay blocked)
    });
    const blocked = new AudioService(() => blockedCtx.ctx as unknown as AudioContext);
    expect(await blocked.unlock()).toBe(false);
    expect(await blocked.startAlarm()).toEqual({ playing: false, blocked: true });
  });

  it("unlocks, starts alarm, stops nodes, and plays test tone", async () => {
    vi.useFakeTimers();
    const fake = createFakeAudioContext("suspended");
    const service = new AudioService(() => fake.ctx as unknown as AudioContext);

    expect(await service.unlock()).toBe(true);
    expect(await service.startAlarm()).toEqual({ playing: true, blocked: false });
    expect(service.isPlaying()).toBe(true);

    // Calling startAlarm again is idempotent
    expect(await service.startAlarm()).toEqual({ playing: true, blocked: false });
    expect(fake.start).toHaveBeenCalledTimes(2);

    // Test tone while alarm already playing returns true without interrupting alarm
    expect(await service.playTestTone()).toBe(true);

    service.stopAlarm();
    expect(service.isPlaying()).toBe(false);
    expect(fake.stop).toHaveBeenCalledTimes(2);

    // Test tone starts and stops automatically after timeout
    expect(await service.playTestTone(500)).toBe(true);
    expect(service.isPlaying()).toBe(true);
    vi.advanceTimersByTime(500);
    expect(service.isPlaying()).toBe(false);
  });
});
