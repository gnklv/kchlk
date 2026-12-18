import { expect, it } from "vitest";
import { getBarbellBenchPressPose } from "../domain/barbellBenchPress";
import { getFigureProportions } from "../domain/proportions";
import { projectBenchMuscles } from "./benchMuscles";
import { benchCamera } from "../presentation/benchCamera";
import { benchHighlights } from "./benchMuscles";
import { buildSolids } from "./model";

it.each([true, false])(
  "projects the bench press fan and upper arm onto their own surfaces, woman=%s",
  (woman) => {
    for (const progress of [0, 0.5, 1]) {
      const pose = getBarbellBenchPressPose(
        progress,
        getFigureProportions(woman),
      );
      const parts = buildSolids({
        bench: pose,
        woman,
        muscle: true,
        trail: false,
        path: [],
        closeUp: true,
      });
      for (const [azimuthDeg, elevationDeg] of [
        [0, 0],
        [70, -25],
        [90, 0],
        [0, -90],
        [180, 0],
      ] as const) {
        const layers = projectBenchMuscles(
          parts,
          { azimuthDeg, elevationDeg },
          pose,
        );
        for (const layer of layers) {
          expect(parts.some((p) => p.group === layer.groups[0])).toBe(true);
          expect(layer.opacity).toBeGreaterThan(0);
          expect(layer.opacity).toBeLessThanOrEqual(1);
          expect(JSON.stringify(layer.muscle)).not.toMatch(/NaN|Infinity|null/);
        }
        const chest = layers.filter((l) => l.key.startsWith("pectoral"));
        if (azimuthDeg === 0 && elevationDeg === 0) {
          expect(chest).toHaveLength(2);
          expect(chest[0]!.groups).toEqual([woman ? "top" : "torso"]);
          expect(chest[0]!.muscle.fibres).toHaveLength(5);
          expect(chest[0]!.muscle.end.x).toBeCloseTo(-chest[1]!.muscle.end.x);
        }
        if (azimuthDeg === 90) expect(chest).toHaveLength(1);
        if (azimuthDeg === 180) expect(chest).toHaveLength(0);
      }
    }
  },
);

it.each([false, true])(
  "separates triceps heads and varies each colour cue, woman=%s",
  (woman) => {
    const at = (p: number) =>
      getBarbellBenchPressPose(p, getFigureProportions(woman));
    const pose = at(0.68);
    const parts = buildSolids({
      bench: pose,
      woman,
      muscle: true,
      trail: false,
      path: [],
      closeUp: true,
    });
    const { camera } = benchCamera({ azimuthDeg: 105, elevationDeg: -50 });
    const heads = (deep: boolean) =>
      projectBenchMuscles(parts, camera, pose, deep).filter(
        (l) => l.key.startsWith("triceps") && !l.key.endsWith("-1"),
      );
    expect(heads(false).map((l) => l.key)).toEqual([
      "triceps-long1",
      "triceps-lateral1",
    ]);
    expect(heads(true).map((l) => l.key)).toEqual(["triceps-medial1"]);
    expect(heads(false)[0]!.muscle.layers).not.toEqual(
      heads(false)[1]!.muscle.layers,
    );
    const start = benchHighlights(at(0)),
      mid = benchHighlights(pose),
      end = benchHighlights(at(1));
    for (const key of ["pectoral", "triceps", "deltoid"] as const) {
      expect(mid[key]).toBeGreaterThan(start[key]);
      expect(end[key]).toBeLessThanOrEqual(1);
    }
    expect(mid.deltoid).toBeLessThan(Math.min(mid.pectoral, mid.triceps));
    expect(end.pectoral).toBeGreaterThan(mid.pectoral);
    expect(mid.triceps).toBeGreaterThan(end.triceps);
  },
);
