import { expect, it } from "vitest";
import { buildSolids } from "../../illustration/model";
import { muscleLayers } from "../../illustration/scene";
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

it.each([false, true])(
  "emphasizes the quads during sled descent without varying the hip cue, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    for (const deep of [false, true]) {
      let previous = 0;
      let hip: number | undefined;
      for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
        const sled = legPressPose(progress, shape);
        const figure = {
          sled,
          woman,
          solids: buildSolids({ sled, woman }),
          muscle: true,
          trail: false,
          path: [],
          closeUp: false,
          marker: sled.right.tip,
          progress,
        };
        const layers = muscleLayers(
          figure,
          { azimuthDeg: 125, elevationDeg: 10 },
          deep,
          new Map(),
        );
        const quad = layers.find((l) => l.key === "quad1")!.torque!;
        const glute = layers.find((l) => l.key === "glute1")!.torque!;
        expect(quad).toBeGreaterThan(previous);
        expect(quad).toBeLessThanOrEqual(1);
        expect(glute).toBeGreaterThan(0);
        hip ??= glute;
        expect(glute).toBe(hip);
        previous = quad;
      }
    }
  },
);
