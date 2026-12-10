export interface WakeLockSentinelLike {
  release(): Promise<void>;
  addEventListener(type: "release", listener: () => void): void;
}

export interface WakeLockNavigatorLike {
  wakeLock?: {
    request(type: "screen"): Promise<WakeLockSentinelLike>;
  };
}

export class WakeLockService {
  private sentinel: WakeLockSentinelLike | null = null;
  private pending = false;
  private readonly getNavigator: () => WakeLockNavigatorLike | null;
  private readonly isVisible: () => boolean;

  constructor(
    getNavigator: () => WakeLockNavigatorLike | null = () =>
      typeof navigator !== "undefined" ? (navigator as WakeLockNavigatorLike) : null,
    isVisible: () => boolean = () =>
      typeof document !== "undefined" ? document.visibilityState === "visible" : false,
  ) {
    this.getNavigator = getNavigator;
    this.isVisible = isVisible;
  }

  isActive(): boolean {
    return this.sentinel !== null;
  }

  async sync(shouldKeepAwake: boolean): Promise<void> {
    if (shouldKeepAwake) {
      if (this.sentinel || this.pending || !this.isVisible()) {
        return;
      }
      const nav = this.getNavigator();
      if (!nav?.wakeLock) {
        return;
      }

      this.pending = true;
      try {
        const sentinel = await nav.wakeLock.request("screen");
        this.sentinel = sentinel;
        sentinel.addEventListener("release", () => {
          if (this.sentinel === sentinel) {
            this.sentinel = null;
          }
        });
      } catch {
        this.sentinel = null;
      } finally {
        this.pending = false;
      }
      return;
    }

    await this.release();
  }

  async release(): Promise<void> {
    if (!this.sentinel) {
      return;
    }
    const current = this.sentinel;
    this.sentinel = null;
    try {
      await current.release();
    } catch {
      // Ignore already released sentinel.
    }
  }
}
