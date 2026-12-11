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
  private requestVersion = 0;
  private retryAfterMs = 0;
  private readonly getNavigator: () => WakeLockNavigatorLike | null;
  private readonly isVisible: () => boolean;
  private readonly now: () => number;

  constructor(
    getNavigator: () => WakeLockNavigatorLike | null = () =>
      typeof navigator !== "undefined" ? (navigator as WakeLockNavigatorLike) : null,
    isVisible: () => boolean = () =>
      typeof document !== "undefined" ? document.visibilityState === "visible" : false,
    now: () => number = () => Date.now(),
  ) {
    this.getNavigator = getNavigator;
    this.isVisible = isVisible;
    this.now = now;
  }

  isActive(): boolean {
    return this.sentinel !== null;
  }

  async sync(shouldKeepAwake: boolean): Promise<void> {
    if (!shouldKeepAwake || !this.isVisible()) {
      this.requestVersion += 1;
      this.pending = false;
      this.retryAfterMs = 0;
      await this.release();
      return;
    }

    if (this.sentinel || this.pending || this.now() < this.retryAfterMs) {
      return;
    }

    const nav = this.getNavigator();
    if (!nav?.wakeLock) {
      return;
    }

    const requestVersion = ++this.requestVersion;
    this.pending = true;
    try {
      const sentinel = await nav.wakeLock.request("screen");
      if (requestVersion !== this.requestVersion || !this.isVisible()) {
        await this.releaseSentinel(sentinel);
        return;
      }

      this.retryAfterMs = 0;
      this.sentinel = sentinel;
      sentinel.addEventListener("release", () => {
        if (this.sentinel === sentinel) {
          this.sentinel = null;
        }
      });
    } catch {
      this.retryAfterMs = this.now() + 5_000;
    } finally {
      if (requestVersion === this.requestVersion) {
        this.pending = false;
      }
    }
  }

  async release(): Promise<void> {
    this.requestVersion += 1;
    this.pending = false;
    this.retryAfterMs = 0;
    if (!this.sentinel) {
      return;
    }
    const current = this.sentinel;
    this.sentinel = null;
    await this.releaseSentinel(current);
  }

  private async releaseSentinel(sentinel: WakeLockSentinelLike): Promise<void> {
    try {
      await sentinel.release();
    } catch {
      // Ignore already released sentinel.
    }
  }
}
