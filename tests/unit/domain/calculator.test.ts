import { describe, expect, it } from "vitest";
import {
  calculateValue,
  DEFAULT_CALC_INPUTS,
  DEFAULT_CALC_MODE,
  formatCalculatorResult,
  formatPtBrNumber,
  isCalcMode,
  isPositiveFinite,
  parseDecimalInput,
} from "../../../src/domain/calculator";
import {
  COFFEE_PRESETS,
  isPresetValue,
  isTimerPresetSeconds,
  RATIO_PRESETS,
  TIMER_PRESETS,
  WATER_PRESETS,
} from "../../../src/domain/presets";

describe("presets", () => {
  it("contains all approved prototype presets", () => {
    expect(WATER_PRESETS).toContain(500);
    expect(COFFEE_PRESETS).toContain(33);
    expect(RATIO_PRESETS).toContain(16.5);
    expect(TIMER_PRESETS[0]).toEqual({ seconds: 240, label: "Prensa francesa · 4 min" });
  });

  it("checks preset membership accurately", () => {
    expect(isPresetValue(WATER_PRESETS, 500)).toBe(true);
    expect(isPresetValue(WATER_PRESETS, 555)).toBe(false);
    expect(isTimerPresetSeconds(240)).toBe(true);
    expect(isTimerPresetSeconds(45)).toBe(false);
  });
});

describe("calculator", () => {
  it("exposes prototype defaults", () => {
    expect(DEFAULT_CALC_MODE).toBe("coffee");
    expect(DEFAULT_CALC_INPUTS).toEqual({ water: 500, coffee: 33, ratio: 15 });
  });

  it("validates modes and finite positive numbers", () => {
    expect(isCalcMode("coffee")).toBe(true);
    expect(isCalcMode("water")).toBe(true);
    expect(isCalcMode("ratio")).toBe(true);
    expect(isCalcMode("other")).toBe(false);

    expect(isPositiveFinite(10)).toBe(true);
    expect(isPositiveFinite(0)).toBe(false);
    expect(isPositiveFinite(-5)).toBe(false);
    expect(isPositiveFinite(Number.NaN)).toBe(false);
    expect(isPositiveFinite(Number.POSITIVE_INFINITY)).toBe(false);
  });

  it("parses decimal inputs in pt-BR and dot notation safely", () => {
    expect(parseDecimalInput(16.5)).toBe(16.5);
    expect(parseDecimalInput(0)).toBeNull();
    expect(parseDecimalInput(" 16,5 ")).toBe(16.5);
    expect(parseDecimalInput("33.25")).toBe(33.25);
    expect(parseDecimalInput("")).toBeNull();
    expect(parseDecimalInput("   ")).toBeNull();
    expect(parseDecimalInput("-10")).toBeNull();
    expect(parseDecimalInput("1,2,3")).toBeNull();
    expect(parseDecimalInput("abc")).toBeNull();
    expect(parseDecimalInput("0")).toBeNull();
    expect(parseDecimalInput("1e500")).toBeNull();
  });

  it("computes coffee, water, and ratio without rounding intermediate values", () => {
    expect(calculateValue("coffee", { water: 500, coffee: 33, ratio: 15 })).toBeCloseTo(
      33.3333,
      3,
    );
    expect(calculateValue("water", { water: 500, coffee: 30, ratio: 16.5 })).toBe(495);
    expect(calculateValue("ratio", { water: 500, coffee: 30, ratio: 15 })).toBeCloseTo(
      16.6667,
      3,
    );
  });

  it("returns null for invalid operands or overflowed results", () => {
    expect(calculateValue("coffee", { water: 0, coffee: 33, ratio: 15 })).toBeNull();
    expect(calculateValue("coffee", { water: 500, coffee: 33, ratio: 0 })).toBeNull();
    expect(calculateValue("coffee", { water: 1e308, coffee: 1, ratio: 1e-10 })).toBeNull();
    expect(calculateValue("water", { water: 500, coffee: 0, ratio: 15 })).toBeNull();
    expect(calculateValue("water", { water: 500, coffee: 10, ratio: -1 })).toBeNull();
    expect(calculateValue("water", { water: 1, coffee: 1e308, ratio: 10 })).toBeNull();
    expect(calculateValue("ratio", { water: 0, coffee: 30, ratio: 15 })).toBeNull();
    expect(calculateValue("ratio", { water: 500, coffee: 0, ratio: 15 })).toBeNull();
    expect(calculateValue("ratio", { water: 1e308, coffee: 1e-10, ratio: 15 })).toBeNull();
  });

  it("formats results according to pt-BR rules", () => {
    expect(formatPtBrNumber(16.5, 1)).toBe("16,5");
    expect(formatCalculatorResult("coffee", { water: 500, coffee: 33, ratio: 15 })).toEqual({
      mode: "coffee",
      label: "Café",
      value: 500 / 15,
      display: "33 g",
    });
    expect(formatCalculatorResult("water", { water: 500, coffee: 33, ratio: 16.5 })).toEqual({
      mode: "water",
      label: "Água",
      value: 544.5,
      display: "545 ml",
    });
    expect(formatCalculatorResult("ratio", { water: 500, coffee: 30, ratio: 15 })).toEqual({
      mode: "ratio",
      label: "Proporção",
      value: 500 / 30,
      display: "1:16,67",
    });
    expect(formatCalculatorResult("coffee", { water: 0, coffee: 33, ratio: 15 })).toEqual({
      mode: "coffee",
      label: "Café",
      value: null,
      display: "—",
    });
  });
});
