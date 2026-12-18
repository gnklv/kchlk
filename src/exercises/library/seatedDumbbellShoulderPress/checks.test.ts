import { it, expect } from "vitest";
import motion, { shoulderPressPose } from "./motion";
import { flexion } from "../../domain/body";
import { getFigureProportions } from "../../domain/proportions";
import { uprightBench } from "../../equipment/dimensions";
import { buildSolids } from "../../illustration/model";
import { muscleLayers } from "../../illustration/scene";
import { shoulderPressBench } from "../../illustration/bench";

it.each([false, true])(
  "keeps both handles square to the forearms and clear of the head, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (progress: number) => shoulderPressPose(progress, shape);
    const start = at(0);
    const top = at(1);
    const bend = ({ shoulder, elbow, grip }: typeof start.right) =>
      180 * flexion(shoulder, elbow, grip);
    expect(bend(start.right)).toBeGreaterThan(90);
    expect(bend(top.right)).toBeLessThan(6);
    expect(top.right.grip[0]).toBeLessThan(start.right.grip[0]);
    let previous = start;
    for (let i = 1; i <= 395; i++) {
      const sample = motion.repetition.sample(i / 395);
      const pose = at(sample.progress);
      expect(pose.left.grip[1]).toBeCloseTo(pose.right.grip[1]);
      expect(pose.left.grip[0]).toBeCloseTo(-pose.right.grip[0]);
      for (const key of ["left", "right"] as const) {
        const { axis, grip, elbow, shoulder, ankle, rearPlate, frontPlate } =
          pose[key];
        expect(ankle).toEqual(start[key].ankle);
        expect(elbow[2]).toBeGreaterThan(shoulder[2]);
        expect(Math.hypot(...axis)).toBeCloseTo(1);
        expect(
          axis.reduce((sum, v, j) => sum + v * (grip[j]! - elbow[j]!), 0),
        ).toBeCloseTo(0, 8);
        expect(
          (grip[1] - previous[key].grip[1]) * (i <= 175 ? 1 : -1),
        ).toBeGreaterThan(0);
        // Bound each disc by a sphere enclosing its radius and half-width.
        for (const [x, y] of [rearPlate, frontPlate]) {
          expect(Math.abs(x)).toBeGreaterThan(18);
          expect(Math.hypot(x, Math.max(0, y - 195))).toBeGreaterThan(25 + 18);
        }
      }
      previous = pose;
    }
    expect(previous).toEqual(start);
  },
);

it.each([false, true])(
  "uses the upright support and separates visible and deep press layers, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const press = shoulderPressPose(0.45, shape);
    const solids = buildSolids({ press, woman });
    const [seat, back] = shoulderPressBench();
    expect(seat!.rings.at(-1)![0][1]).toBe(uprightBench.seatY);
    const [c, , d] = back!.rings[2]!;
    expect(c[2] + d[2]).toBe(uprightBench.backZ);
    const soles = solids.filter((s) => s.color === "var(--sole)");
    expect(soles).toHaveLength(2);
    for (const sole of soles)
      expect(sole.rings[0]![0][1]).toBe(uprightBench.floorY);
    const figure = {
      press,
      woman,
      solids,
      muscle: true,
      closeUp: false,
      trail: true,
      path: [],
      progress: press.progress,
      marker: press.right.grip,
    };
    const keys = (deep: boolean) =>
      [0, 90, 150, 180]
        .flatMap((azimuthDeg) =>
          muscleLayers(
            figure,
            { azimuthDeg, elevationDeg: 0 },
            deep,
            new Map(),
          ),
        )
        .map((layer) => layer.key);
    const surface = keys(false);
    expect(surface).toEqual(
      expect.arrayContaining([
        "deltoid1",
        "middle-deltoid1",
        "triceps-long1",
        "triceps-lateral1",
      ]),
    );
    expect(surface.some((k) => k.startsWith("pectoral"))).toBe(false);
    expect(keys(true)).toContain("triceps-medial1");
    expect(keys(true)).not.toContain("triceps-long1");
  },
);
