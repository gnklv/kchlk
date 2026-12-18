import { it, expect } from "vitest";
import motion, { legExtensionPose } from "./motion";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { legStation } from "../../equipment/lever";
import { buildSolids } from "../../illustration/model";
import { intermediateRing } from "../../illustration/surface";
import { muscleLayers } from "../../illustration/scene";

it.each([false, true])(
  "keeps the roller on the distal shins with free feet, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (t: number) => legExtensionPose(t, shape);
    const start = at(0);
    const bend = ({ right: { hip, knee, ankle } }: typeof start) =>
      180 * flexion(hip, knee, ankle);
    expect(bend(start)).toBeCloseTo(90);
    expect(bend(at(1))).toBeGreaterThan(0);
    expect(bend(at(1))).toBeLessThan(10);
    let last = start;
    for (let i = 1; i <= 380; i++) {
      const { progress } = motion.repetition.sample(i / 380);
      const pose = at(progress);
      const { pivot, roller } = pose;
      expect(pivot).toEqual(start.pivot);
      expect(
        Math.hypot(roller[1] - pivot[1], roller[2] - pivot[2]),
      ).toBeCloseTo(
        Math.hypot(
          legStation.armLength,
          legStation.shinDepth + legStation.rollerRadius,
        ),
        8,
      );
      expect(
        (pose.right.ankle[1] - last.right.ankle[1]) * (i <= 165 ? 1 : -1),
      ).toBeGreaterThan(0);
      for (const key of ["left", "right"] as const) {
        expect(pose[key].knee).toEqual(start[key].knee);
        expect(pose[key].grip).toEqual(start[key].grip);
      }
      if (i % 10 === 0) {
        const parts = buildSolids({ legExtension: pose, woman });
        for (const { rings, group, color } of parts) {
          if (color === "var(--sole)")
            for (const [center, w, d] of rings)
              expect(center[1] - Math.hypot(w[1], d[1])).toBeGreaterThan(
                legStation.floorY,
              );
          if (!group?.startsWith("shin")) continue;
          // Compare the roller with the front meridian of the drawn calf.
          const rows = rings.flatMap((r, j) =>
            j === rings.length - 1 ? [r] : [r, intermediateRing(rings, j)],
          );
          const gap = Math.min(
            ...rows.slice(1).map(([b, , db], j) => {
              const [a, , da] = rows[j]!;
              const y = a[1] + da[1] - roller[1],
                z = a[2] + da[2] - roller[2];
              const dy = b[1] + db[1] - roller[1] - y,
                dz = b[2] + db[2] - roller[2] - z;
              const u = Math.max(
                0,
                Math.min(1, -(y * dy + z * dz) / (dy * dy + dz * dz)),
              );
              return (
                Math.hypot(y + u * dy, z + u * dz) - legStation.rollerRadius
              );
            }),
          );
          expect(Math.abs(gap)).toBeLessThan(1);
        }
      }
      last = pose;
    }
    expect(last).toEqual(start);
  },
);

it("exposes the deep quadriceps without the squat glute layer", () => {
  const legExtension = legExtensionPose(0.5, getFigureProportions(false));
  const solids = buildSolids({ legExtension, woman: false });
  const figure = {
    legExtension,
    woman: false,
    solids,
    muscle: true,
    trail: false,
    path: [],
    closeUp: false,
    marker: legExtension.right.tip,
    progress: 0.5,
  };
  const layers = (deep: boolean) =>
    muscleLayers(figure, { azimuthDeg: 60, elevationDeg: 14 }, deep, new Map());
  expect(
    layers(false)
      .map((l) => l.key)
      .sort(),
  ).toEqual(["quad-1", "quad1"]);
  expect(layers(true)[0]!.muscle).not.toEqual(layers(false)[0]!.muscle);
});
