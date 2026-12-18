import { expect, it } from "vitest";
import { getLatPulldownPose } from "../domain/latPulldown";
import { getFigureProportions } from "../domain/proportions";
import { torso } from "./torso";
import { intermediateRing } from "./surface";

it.each([false, true])(
  "clears the head and upper chest on the way to the sternum, woman=%s",
  (woman) => {
    const pose = (t: number) =>
      getLatPulldownPose(t, getFigureProportions(woman));
    let clearance = Infinity;
    for (let j = 0; j <= 100; j++) {
      const {
        center,
        pitch,
        extension,
        bar: [, by, bz],
      } = pose(j / 100);
      const parts = torso(center, pitch, woman, "default", extension);
      // Compare the handle with the animated front meridian in the same frame.
      for (const { rings } of parts) {
        const rows = rings.flatMap((ring, i) =>
          i === rings.length - 1 ? [ring] : [ring, intermediateRing(rings, i)],
        );
        for (let i = 1; i < rows.length; i++) {
          const [a, , r] = rows[i - 1]!,
            [b, , s] = rows[i]!;
          const y = a[1] + r[1],
            z = a[2] + r[2];
          const dy = b[1] + s[1] - y,
            dz = b[2] + s[2] - z;
          if (Math.max(y, y + dy) < 108) continue;

          const t = Math.max(
            0,
            Math.min(
              1,
              ((by - y) * dy + (bz - z) * dz) / (dy * dy + dz * dz || 1),
            ),
          );
          clearance = Math.min(
            clearance,
            Math.hypot(by - y - t * dy, bz - z - t * dz) - 4.2,
          );
        }
      }
    }
    expect(clearance).toBeGreaterThan(0);
  },
);
