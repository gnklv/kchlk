import { it, expect } from "vitest";
import motion, { legCurlPose } from "./motion";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { curlLever } from "../../equipment/curlLever";
import { limbs } from "../../illustration/limbs";
import { intermediateRing } from "../../illustration/surface";

it.each([false, true])(
  "keeps a prone torso and rolls against both lower calves, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = legCurlPose(0, shape);
    let previous = 0;
    for (let tick = 0; tick <= 76; tick++) {
      const { progress } = motion.repetition.sample(tick / 76);
      const pose = legCurlPose(progress, shape);
      const { roller, pivot } = pose;
      const { knee, hip, ankle } = pose.right;
      const bend = 180 * flexion(hip, knee, ankle);
      expect(tick <= 33 ? bend - previous : previous - bend).toBeGreaterThan(0);
      if (tick === 0) expect(bend).toBeLessThan(10);
      if (tick === 33) expect(bend).toBeCloseTo(105, 0);
      if (tick === 76) expect(pose).toEqual(start);
      previous = bend;
      expect(
        Math.hypot(roller[1] - pivot[1], roller[2] - pivot[2]),
      ).toBeCloseTo(
        Math.hypot(
          curlLever.armLength,
          curlLever.shinDepth + curlLever.rollerRadius,
        ),
        8,
      );
      for (const sign of [-1, 1] as const) {
        const key = sign === 1 ? "right" : "left";
        for (const part of ["hip", "shoulder", "grip", "knee"] as const)
          expect(pose[key][part]).toEqual(start[key][part]);
        const solids = limbs(pose[key], woman, sign, true, "grip", undefined, {
          shoeAngle: pose.angle,
        });
        const { rings } = solids.find((s) => s.group === "shin" + sign)!;
        const rows = rings.flatMap((r, i) =>
          i === rings.length - 1 ? [r] : [r, intermediateRing(rings, i)],
        );
        const gap = Math.min(
          ...rows.slice(1).map(([b, , db], i) => {
            const [a, , da] = rows[i]!;
            const y = a[1] - da[1] - roller[1],
              z = a[2] - da[2] - roller[2];
            const dy = b[1] - db[1] - roller[1] - y,
              dz = b[2] - db[2] - roller[2] - z;
            const t = Math.max(
              0,
              Math.min(1, -(y * dy + z * dz) / (dy * dy + dz * dz)),
            );
            return Math.hypot(y + t * dy, z + t * dz) - curlLever.rollerRadius;
          }),
        );
        expect(Math.abs(gap)).toBeLessThan(1);
      }
    }
  },
);
