import { romanianPose } from "../../families/romanianHinge";
import { floorY } from "../../families/barbellHinge";
import { lengths, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { advance, dumbbell } from "../../equipment/dumbbell";
import { defineMovement } from "../../domain/defineMovement";
import {
  createRepetition,
  cosineEase,
  smoothStep,
} from "../../domain/repetition";

export default defineMovement({
  repetition: createRepetition(
    { durationMs: 2600, ease: cosineEase },
    { durationMs: 1900, ease: smoothStep },
  ),
  pose(progress, shape) {
    const base = romanianPose(progress, shape);
    const { center, pitch, kneeDrive } = base;
    const reach = lengths.upperArm + lengths.elbowToGrip;
    const contacts: { name: string; point: Point3; target: Point3 }[] = [];
    function side(sign: Side) {
      const { hip, knee, ankle, shoulder, clavicle } =
        sign === 1 ? base.right : base.left;
      // With no shaft between the hands, let both weights pass beside the legs.
      const dx = sign * 72 - shoulder[0],
        dz = base.bar[2] - 15 - shoulder[2];
      const drop = Math.sqrt(reach ** 2 - dx ** 2 - dz ** 2);
      const direction: Point3 = [dx / reach, -drop / reach, dz / reach];
      const elbow = advance(shoulder, direction, lengths.upperArm);
      const grip = advance(shoulder, direction, reach);
      const scale = Math.hypot(drop, dz);
      const axis: Point3 = [0, dz / scale, drop / scale];
      const weight = dumbbell(grip, axis);
      const suffix = sign === 1 ? " справа" : " слева";
      contacts.push(
        {
          name: "Опора" + suffix,
          point: ankle,
          target: [32 * sign, floorY + 17, 0],
        },
        {
          name: "Хват" + suffix,
          point: grip,
          target: advance(weight.frontPlate, axis, -20),
        },
      );
      return {
        hip,
        knee,
        ankle,
        clavicle,
        shoulder,
        elbow,
        ...weight,
        tip: advance(grip, axis, 25),
      };
    }
    return {
      dumbbellHinge: {
        center,
        pitch,
        kneeDrive,
        progress,
        left: side(-1),
        right: side(1),
        contacts,
      },
    };
  },
  track: ({ dumbbellHinge }) => dumbbellHinge.right.tip,
});
