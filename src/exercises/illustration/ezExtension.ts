import type { ezExtensionPose } from "../library/lyingEzBarTricepsExtension/motion";
import { benchFloorZ } from "../equipment/dimensions";
import { pressBench } from "./bench";
import { plate, cylinder } from "./handWeight";
import { limbs } from "./limbs";
import { torso } from "./torso";
import type { Solid } from "./surface";
import type { Point3 } from "../domain/geometry";

function shaft(a: Point3, b: Point3): Solid {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2];
  const span = Math.hypot(dx, dy, dz);
  return cylinder(
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    span + 1.5,
    3,
    "var(--steel)",
    [dx / span, dy / span, dz / span],
  );
}

export function ezExtensionSolids(
  { left, right, center, pitch }: ReturnType<typeof ezExtensionPose>,
  woman: boolean,
): Solid[] {
  return [
    ...pressBench(pitch),
    ...torso(center, pitch, woman, "supine"),
    ...limbs(left, woman, -1, false, "grip", undefined, benchFloorZ),
    ...limbs(right, woman, 1, false, "grip", undefined, benchFloorZ),
    ...[
      shaft(left.inner, right.inner),
      ...[left, right].flatMap(({ inner, outer, collar, plate: disc, tip }) => [
        shaft(inner, outer),
        shaft(outer, collar),
        cylinder(
          [(collar[0] + tip[0]) / 2, tip[1], tip[2]],
          Math.abs(tip[0] - collar[0]),
          4,
          "var(--chrome)",
        ),
        ...plate(disc, 10, 20),
      ]),
    ].map((part) => ({ ...part, group: "barbell" })),
  ];
}
