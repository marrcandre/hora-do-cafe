export const WATER_PRESETS = [
  100, 150, 200, 250, 300, 400, 500, 600, 750, 800, 1000, 1200, 1500, 2000,
] as const;

export const COFFEE_PRESETS = [
  10, 15, 18, 20, 24, 25, 27, 30, 33, 35, 36, 40, 45, 50, 60, 67, 73, 80, 90, 100,
] as const;

export const RATIO_PRESETS = [14, 15, 16, 16.5, 17, 18] as const;

export interface TimerPresetOption {
  readonly seconds: number;
  readonly label: string;
}

export const TIMER_PRESETS: readonly TimerPresetOption[] = [
  { seconds: 240, label: "Prensa francesa · 4 min" },
  { seconds: 30, label: "30 segundos" },
  { seconds: 60, label: "1 minuto" },
  { seconds: 120, label: "2 minutos" },
  { seconds: 180, label: "3 minutos" },
  { seconds: 300, label: "5 minutos" },
] as const;

export function isPresetValue(presets: readonly number[], value: number): boolean {
  return presets.includes(value);
}

export function isTimerPresetSeconds(seconds: number): boolean {
  return TIMER_PRESETS.some((preset) => preset.seconds === seconds);
}
