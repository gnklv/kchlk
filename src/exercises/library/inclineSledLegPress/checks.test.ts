import { expect, it } from "vitest";
import { legPressPose } from "./motion";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { shoe } from "../../illustration/shoe";
import { onPlate } from "../../equipment/sled";

it.each([false, true])(
  "keeps soles flush on the inclined carriage during bilateral flexion, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = legPressPose(0, shape);
    let previous = 0;
    for (let i = 0; i <= 100; i++) {
      const pose = legPressPose(i / 100, shape);
      const { plate, hub, shoeAngle } = pose;
      expect(hub[1] - start.hub[1]).toBeCloseTo(hub[2] - start.hub[2], 10);
      expect(plate[1] - hub[1]).toBeCloseTo(start.plate[1] - start.hub[1], 10);
      for (const sign of [-1, 1] as const) {
        const { hip, knee, ankle } = sign === 1 ? pose.right : pose.left;
        const angle = flexion(hip, knee, ankle) * 180;
        expect(angle).toBeGreaterThan(previous);
        expect(angle).toBeLessThan(92);
        if (i === 100) expect(angle).toBeGreaterThan(85);
        const sole = shoe([0, 0, 0], sign, false, -17)[1]!.rings[0]!;
        for (const offset of [-1, 1]) {
          const z = sole[0][2] + offset * sole[2][2];
          const p = onPlate(ankle, ankle[0], z, -sole[0][1]);
          expect(
            (p[1] - plate[1]) * Math.cos(shoeAngle) -
              (p[2] - plate[2]) * Math.sin(shoeAngle),
          ).toBeCloseTo(0, 9);
        }
      }
      const { hip, knee, ankle } = pose.right;
      previous = flexion(hip, knee, ankle) * 180;
    }
  },
);
