export type CalcMode = "coffee" | "water" | "ratio";

export interface CalcInputs {
  water: number;
  coffee: number;
  ratio: number;
}

export interface CalcResult {
  mode: CalcMode;
  label: string;
  value: number | null;
  display: string;
}

export const DEFAULT_CALC_MODE: CalcMode = "coffee";

export const DEFAULT_CALC_INPUTS: Readonly<CalcInputs> = {
  water: 500,
  coffee: 33,
  ratio: 15,
};

const MODE_LABELS: Record<CalcMode, string> = {
  coffee: "Café",
  water: "Água",
  ratio: "Proporção",
};

export function isCalcMode(value: unknown): value is CalcMode {
  return value === "coffee" || value === "water" || value === "ratio";
}

export function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

export function parseDecimalInput(raw: string | number): number | null {
  if (typeof raw === "number") {
    return isPositiveFinite(raw) ? raw : null;
  }

  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const normalized = trimmed.replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) {
    return null;
  }

  const parsed = Number(normalized);
  return isPositiveFinite(parsed) ? parsed : null;
}

export function formatPtBrNumber(value: number, maxFractionDigits: number): string {
  return value.toLocaleString("pt-BR", {
    maximumFractionDigits: maxFractionDigits,
  });
}

export function calculateValue(mode: CalcMode, inputs: CalcInputs): number | null {
  const { water, coffee, ratio } = inputs;

  if (mode === "coffee") {
    if (!isPositiveFinite(water) || !isPositiveFinite(ratio)) return null;
    const result = water / ratio;
    return isPositiveFinite(result) ? result : null;
  }

  if (mode === "water") {
    if (!isPositiveFinite(coffee) || !isPositiveFinite(ratio)) return null;
    const result = coffee * ratio;
    return isPositiveFinite(result) ? result : null;
  }

  if (!isPositiveFinite(water) || !isPositiveFinite(coffee)) return null;
  const result = water / coffee;
  return isPositiveFinite(result) ? result : null;
}

export function formatCalculatorResult(mode: CalcMode, inputs: CalcInputs): CalcResult {
  const value = calculateValue(mode, inputs);
  const label = MODE_LABELS[mode];

  if (value === null) {
    return { mode, label, value: null, display: "—" };
  }

  if (mode === "ratio") {
    return {
      mode,
      label,
      value,
      display: `1:${formatPtBrNumber(value, 2)}`,
    };
  }

  const unit = mode === "coffee" ? "g" : "ml";
  return {
    mode,
    label,
    value,
    display: `${formatPtBrNumber(Math.round(value), 0)} ${unit}`,
  };
}
