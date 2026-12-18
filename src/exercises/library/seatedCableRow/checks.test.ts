import { it, expect } from "vitest";
import movement, { rowPose } from "./motion";
import { getFigureProportions } from "../../domain/proportions";
import { projectCableMuscles } from "../../illustration/cableMuscles";
import { footplateAngle } from "../../equipment/dimensions";
import { buildSolids } from "../../illustration/model";

it.each([false, true])(
  "keeps both feet braced, returns the stack and pulls past the torso, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = rowPose(0, shape),
      finish = rowPose(1, shape);
    const length = (p: typeof start) =>
      Math.hypot(p.pulley[1] - p.attachment[1], p.pulley[2] - p.attachment[2]);
    expect(start.stackLift).toBe(0);
    expect(finish.right.elbow[2]).toBeLessThan(finish.right.shoulder[2]);
    expect(finish.right.shoulder[2]).toBeLessThan(start.right.shoulder[2]);
    expect(finish.bar[1]).toBeLessThan(finish.right.shoulder[1]);
    let last = start;
    for (let i = 1; i <= 390; i++) {
      const { progress, returning } = movement.repetition.sample(i / 390);
      const pose = rowPose(progress, shape);
      expect(pose.center).toEqual(start.center);
      expect(pose.pitch).toBe(start.pitch);
      expect(pose.stackLift).toBeCloseTo(length(pose) - length(start), 8);
      expect(
        (pose.stackLift - last.stackLift) * (returning || i === 390 ? -1 : 1),
      ).toBeGreaterThan(0);
      for (const side of ["left", "right"] as const) {
        const { ankle, knee, elbow, grip } = pose[side];
        expect(ankle).toEqual(start[side].ankle);
        expect(knee).toEqual(start[side].knee);
        expect(Math.abs(elbow[0])).toBeGreaterThan(Math.abs(grip[0]));
        expect(grip[1]).toBeGreaterThan(knee[1] + 30);
      }
      last = pose;
    }
    expect(last).toEqual(start);
    const solids = buildSolids({ woman, cablePull: finish });
    const layers = projectCableMuscles(
      finish,
      woman,
      { azimuthDeg: 180, elevationDeg: 0 },
      solids,
    );
    expect(layers.map((l) => l.key)).toEqual(
      expect.arrayContaining([
        "middle-trapezius1",
        "middle-trapezius-1",
        "latissimus-dorsi1",
        "latissimus-dorsi-1",
      ]),
    );
    const soles = solids.filter((part) => part.color === "var(--sole)");
    expect(soles).toHaveLength(2);
    for (const part of soles) {
      const [x, y, z] = part.rings[0]![0];
      const [, ay, az] = x > 0 ? finish.right.ankle : finish.left.ankle;
      expect(
        (z - az) * Math.sin(footplateAngle) -
          (y - ay) * Math.cos(footplateAngle),
      ).toBeCloseTo(17, 6);
    }
  },
);
