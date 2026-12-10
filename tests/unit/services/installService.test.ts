import { describe, expect, it, vi } from "vitest";
import { createInstallManager, type InstallTarget } from "../../../src/services/installService";

function createTarget(userAgent = "Android", installed = false) {
  const listeners = new Map<string, EventListener>();
  const mediaListeners = new Set<(event: MediaQueryListEvent) => void>();
  const media = {
    matches: installed,
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
      mediaListeners.add(listener),
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
      mediaListeners.delete(listener),
  } as unknown as MediaQueryList;
  const target = {
    navigator: { userAgent, platform: "Linux", maxTouchPoints: 0 },
    matchMedia: vi.fn(() => media),
    addEventListener: vi.fn((type: string, listener: EventListener) =>
      listeners.set(type, listener),
    ),
    removeEventListener: vi.fn((type: string) => listeners.delete(type)),
    emit(type: string, event: Event) {
      listeners.get(type)?.(event);
    },
    media,
    mediaListeners,
  } as unknown as InstallTarget & {
    emit(type: string, event: Event): void;
    media: MediaQueryList;
    mediaListeners: Set<(event: MediaQueryListEvent) => void>;
  };
  return target;
}

describe("installService", () => {
  it("captures an install prompt, reports its result, and reacts to appinstalled", async () => {
    const target = createTarget();
    const manager = createInstallManager(target);
    manager.start();
    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: "accepted", platform: "web" }),
    });

    target.emit("beforeinstallprompt", event);
    expect(event.defaultPrevented).toBe(true);
    expect(manager.canInstall.value).toBe(true);
    await expect(manager.install()).resolves.toBe("accepted");
    expect(prompt).toHaveBeenCalledOnce();

    target.emit("appinstalled", new Event("appinstalled"));
    expect(manager.isInstalled.value).toBe(true);
    expect(manager.canInstall.value).toBe(false);
    manager.stop();
  });

  it("provides device guidance and tolerates browsers without matchMedia", () => {
    const target = createTarget(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1",
    );
    target.matchMedia = undefined;
    const manager = createInstallManager(target);
    expect(manager.installGuidance.value).toContain("Safari");
    expect(manager.isInstalled.value).toBe(false);
  });

  it("rejects a failed prompt and reports unavailable after the prompt is consumed", async () => {
    const target = createTarget();
    const manager = createInstallManager(target);
    manager.start();
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: vi.fn().mockRejectedValue(new Error("prompt failed")),
      userChoice: Promise.resolve({ outcome: "dismissed", platform: "web" }),
    });
    target.emit("beforeinstallprompt", event);

    await expect(manager.install()).rejects.toThrow("prompt failed");
    await expect(manager.install()).resolves.toBe("unavailable");
    manager.stop();
  });
});
