import { lengths, type Side } from "../../domain/body";
import { defineMovement } from "../../domain/defineMovement";
import type { Point3 } from "../../domain/geometry";
import { benchFloorZ } from "../../equipment/dimensions";
import { benchRepetition, setup } from "../../families/benchPress";

export function ezExtensionPose(
  progress: number,
  shape: Parameters<typeof setup>[0],
) {
  const { center, pitch, side } = setup(shape, "flat");
  const angle = ((4 + 103 * progress) * Math.PI) / 180;
  const s = Math.sin(angle),
    c = Math.cos(angle);
  const halfGrip = 39;
  const gripRun = 36,
    gripDrop = 10;
  const span = Math.hypot(gripRun, gripDrop);
  const rise = Math.sqrt(
    lengths.upperArm ** 2 - (shape.shoulderOffset - halfGrip) ** 2,
  );
  const contacts: { name: string; point: Point3; target: Point3 }[] = [];
  function arm(sign: Side) {
    const body = side(sign);
    const elbow: Point3 = [sign * halfGrip, body.shoulder[1], rise];
    const grip: Point3 = [
      elbow[0],
      elbow[1] + lengths.elbowToGrip * s,
      rise + lengths.elbowToGrip * c,
    ];
    // The bends rotate with the forearms so the wrists stay neutral.
    const shaft = (x: number, offset = 0): Point3 => [
      sign * x,
      grip[1] + offset * c,
      grip[2] - offset * s,
    ];
    const inner = shaft(halfGrip - gripRun / 2, gripDrop / 2),
      outer = shaft(halfGrip + gripRun / 2, -gripDrop / 2);
    const axis: Point3 = [
      (sign * gripRun) / span,
      (-gripDrop * c) / span,
      (gripDrop * s) / span,
    ];
    const suffix = sign === 1 ? " справа" : " слева";
    const [ax, ay] = body.ankle;
    contacts.push(
      {
        name: "Опора" + suffix,
        point: body.ankle,
        target: [ax, ay, benchFloorZ + 18],
      },
      {
        name: "Хват" + suffix,
        point: grip,
        target: [
          (inner[0] + outer[0]) / 2,
          (inner[1] + outer[1]) / 2,
          (inner[2] + outer[2]) / 2,
        ],
      },
    );
    return {
      ...body,
      elbow,
      grip,
      axis,
      inner,
      outer,
      collar: shaft(73),
      plate: shaft(96),
      tip: shaft(118),
    };
  }
  return { center, pitch, progress, left: arm(-1), right: arm(1), contacts };
}
export default defineMovement({
  repetition: benchRepetition,
  pose: (progress, shape) => ({
    ezExtension: ezExtensionPose(progress, shape),
  }),
  track: ({ ezExtension }) => ezExtension.right.tip,
});
