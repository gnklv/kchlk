import type { ropeExtensionPose } from "../library/standingOverheadRopeExtension/motion";
import type { Point3 } from "../domain/geometry";
import { advance } from "../equipment/dumbbell";
import { limbs } from "./limbs";
import { torso } from "./torso";
import { cylinder } from "./handWeight";
export function ropeExtensionSolids(
  pose: ReturnType<typeof ropeExtensionPose>,
  woman: boolean,
) {
  const { center, pitch, left, right, floorY, pulley, attachment, branch } =
    pose;
  const dy = attachment[1] - pulley[1],
    dz = attachment[2] - pulley[2];
  const span = Math.hypot(dy, dz);
  const axis: Point3 = [0, dy / span, dz / span];
  const rubber = "var(--rubber)";
  return [
    ...torso(center, pitch, woman, "standing"),
    ...limbs(left, woman, -1, false, "grip", undefined, { floorY }),
    ...limbs(right, woman, 1, false, "grip", undefined, { floorY }),
    ...[
      cylinder(advance(pulley, axis, span / 2), span, 1.3, rubber, axis),
      cylinder(attachment, 9, 5, "var(--steel)", axis),
      ...[left, right].flatMap(({ grip, axis }) => [
        cylinder(
          advance(attachment, axis, (branch + 14) / 2),
          branch + 14,
          3.5,
          rubber,
          axis,
        ),
        cylinder(advance(grip, axis, 15), 7, 7, "var(--plate)", axis),
      ]),
    ].map((part) => ({ ...part, group: "rope" })),
  ];
}
