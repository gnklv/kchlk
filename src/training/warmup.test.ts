import { it, expect } from "vitest";
import {
  barLoads,
  calculateWarmup,
  defaultPairs,
  plateSizes,
  kg,
  validPairs,
  warmupKind,
} from "./warmup";
const bar = { bar: 20, pairs: defaultPairs };
it("accepts comma kilograms and keeps calculations in grams", () => {
  expect(kg("62,5")).toBe(62.5);
  for (const bad of ["", "-1", "1e2", "0", "1.0002", "1001", "NaN"])
    expect(kg(bad)).toBeUndefined();
  expect(
    calculateWarmup(0.3, { step: 0.1 }, "short")?.rows?.map((r) => r.weight),
  ).toEqual([0.1, 0.2]);
});
it("uses finite pairs and handles an exact layout that greedy selection misses", () => {
  const pairs = plateSizes.map((n) => (n === 20 ? 1 : n === 15 ? 2 : 0));
  expect(calculateWarmup(80, { bar: 20, pairs }, "short")?.work?.side).toEqual([
    15, 15,
  ]);
  expect(calculateWarmup(100, { bar: 20, pairs }, "short")?.nearby).toEqual([
    90, 120,
  ]);
});
it("picks a minimum count and returns every reachable weight with symmetric plates", () => {
  const result = barLoads(15, defaultPairs);
  expect(result.find((l) => l.weight === 95)?.side).toEqual([20, 20]);
  for (const row of result) {
    expect(row.side.reduce((sum, n) => sum + n * 2, 15)).toBe(row.weight);
    for (const [index, size] of plateSizes.entries())
      expect(row.side.filter((n) => n === size).length).toBeLessThanOrEqual(
        defaultPairs[index]!,
      );
  }
});
it("does not invent pairs or round a working load without confirmation", () => {
  expect(calculateWarmup(101.5, bar, "short")?.nearby).toEqual([100, 102.5]);
  expect(calculateWarmup(15, bar, "short")?.nearby).toEqual([20]);
  expect(
    calculateWarmup(100, { bar: 20, pairs: defaultPairs.map(() => 0) }, "short")
      ?.nearby,
  ).toEqual([20]);
  expect(calculateWarmup(21, { step: 2 }, "short")?.nearby).toEqual([20, 22]);
});
it("never adds the working weight and merges duplicate empty bars", () => {
  expect(calculateWarmup(20, bar, "short")?.rows).toEqual([]);
  expect(calculateWarmup(22.5, bar, "gradual")?.rows).toEqual([
    { weight: 20, reps: 8, side: [] },
  ]);
  expect(
    calculateWarmup(100, bar, "gradual")?.rows?.map((r) => [r.weight, r.reps]),
  ).toEqual([
    [40, 8],
    [60, 5],
    [80, 3],
  ]);
  expect(
    calculateWarmup(25, { step: 2.5 }, "short")?.rows?.map((r) => [
      r.weight,
      r.reps,
    ]),
  ).toEqual([
    [10, 6],
    [20, 6],
  ]);
});
it("rejects invalid equipment and unsupported measurement types", () => {
  expect(validPairs([])).toBe(false);
  expect(validPairs(defaultPairs.map(() => -1))).toBe(false);
  expect(calculateWarmup(100, { step: 0 }, "short")).toBeUndefined();
  expect(calculateWarmup(100, { bar: 20, pairs: [] }, "short")).toBeUndefined();
  for (const id of [
    "forearmPlank",
    "pronatedPullUp",
    "assistedNeutralPullUp",
  ] as const)
    expect(warmupKind(id)).toBeUndefined();
});
