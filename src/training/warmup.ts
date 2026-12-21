import { manifests, type ExerciseId } from "../exercises/library";
import type { Entry } from "./log";

export const plateSizes = [25, 20, 15, 10, 5, 2.5, 1.25, 1, 0.5, 0.25] as const;
export const defaultPairs = [0, 4, 1, 1, 1, 1, 1, 0, 0, 0];
export type Equipment =
  { bar: number; pairs: readonly number[] } | { step: number };
export type WarmupRow = { weight: number; reps: number };
export type Load = { weight: number; side: number[] };
export function kg(text: string) {
  if (!/^\d+(?:[.,]\d{1,3})?$/.test(text)) return;
  const n = Number(text.replace(",", "."));
  return n > 0 && n <= 1000 ? n : undefined;
}
export function warmupKind(id: ExerciseId) {
  const load = manifests[id].load;
  if (
    load === "totalBarbell" ||
    load === "stack" ||
    load === "perDumbbell" ||
    load === "plates"
  )
    return load;
}
export function canWarmUp(entry: Entry) {
  return (
    !!warmupKind(entry.id) &&
    entry.sets.length > 0 &&
    !entry.sets.some((s) => s.done || s.warmup || s.pain || s.pair || s.drop)
  );
}
export function validPairs(counts: readonly number[]) {
  return (
    Array.isArray(counts) &&
    counts.length === plateSizes.length &&
    plateSizes.every(
      (_, i) =>
        Number.isInteger(counts[i]) && counts[i]! >= 0 && counts[i]! <= 10,
    )
  );
}

// Each plate on one sleeve consumes a pair. Keep a minimum-count layout for every reachable total in grams.
export function barLoads(bar: number, pairs: readonly number[]): Load[] {
  if (!kg(String(bar)) || !validPairs(pairs)) return [];
  const totals = new Map<number, number[]>([[Math.round(bar * 1000), []]]);
  plateSizes.forEach((size, i) => {
    for (let n = 0; n < pairs[i]!; n++) {
      for (const [grams, side] of [...totals]) {
        const next = grams + size * 2000;
        const known = totals.get(next);
        if (next <= 1000000 && (!known || side.length + 1 < known.length))
          totals.set(next, [...side, size]);
      }
    }
  });
  return [...totals]
    .sort(([a], [b]) => a - b)
    .map(([grams, side]) => ({ weight: grams / 1000, side }));
}
export type Ramp = "short" | "gradual";
const ramps = {
  short: [
    [40, 6],
    [80, 6],
  ],
  gradual: [
    [40, 8],
    [60, 5],
    [80, 3],
  ],
} as const;
export function calculateWarmup(
  target: number,
  equipment: Equipment,
  ramp: Ramp,
) {
  if (!kg(String(target))) return;
  const grams = Math.round(target * 1000);
  const loads =
    "bar" in equipment ? barLoads(equipment.bar, equipment.pairs) : undefined;
  const step = "step" in equipment ? Math.round(equipment.step * 1000) : 0;
  if (
    loads ? !loads.length : !("step" in equipment && kg(String(equipment.step)))
  )
    return;
  function below(g: number): Load | undefined {
    if (loads) {
      for (let i = loads.length - 1; i >= 0; i--)
        if (Math.round(loads[i]!.weight * 1000) <= g) return loads[i];
      return;
    }
    const weight = (Math.floor(g / step) * step) / 1000;
    return weight ? { weight, side: [] } : undefined;
  }
  const work = below(grams);
  if (work?.weight !== target) {
    const upper = loads
      ? loads.find((l) => l.weight > target)?.weight
      : (Math.ceil(grams / step) * step) / 1000;
    return {
      nearby: [work?.weight, upper].filter(
        (v): v is number => v !== undefined && v <= 1000,
      ),
    };
  }
  const rows: (Load & WarmupRow)[] = [];
  for (const [percent, reps] of ramps[ramp]) {
    const load = below(Math.floor((grams * percent) / 100)) ?? loads?.[0];
    if (load && load.weight < target && load.weight !== rows.at(-1)?.weight)
      rows.push({ ...load, reps });
  }
  return { work, rows };
}
