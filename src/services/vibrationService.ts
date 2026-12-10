export type VibrateFn = (pattern: number | number[]) => boolean;

function defaultVibrate(): VibrateFn | null {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    return (pattern) => navigator.vibrate(pattern);
  }
  return null;
}

export class VibrationService {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private readonly vibrateFn: VibrateFn | null;

  constructor(vibrateFn: VibrateFn | null = defaultVibrate()) {
    this.vibrateFn = vibrateFn;
  }

  isSupported(): boolean {
    return this.vibrateFn !== null;
  }

  vibrateOnce(pattern: number | number[] = [300, 150, 300]): boolean {
    if (!this.vibrateFn) {
      return false;
    }
    try {
      return this.vibrateFn(pattern);
    } catch {
      return false;
    }
  }

  startAlarmVibration(repeatIntervalMs = 1500): boolean {
    if (!this.vibrateFn) {
      return false;
    }
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.vibrateOnce([300, 150, 300]);
    this.intervalId = setInterval(() => {
      this.vibrateOnce([300, 150, 300]);
    }, repeatIntervalMs);
    return true;
  }

  stopVibration(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.vibrateFn) {
      try {
        this.vibrateFn(0);
      } catch {
        // Ignore platform vibration errors.
      }
    }
  }
}
