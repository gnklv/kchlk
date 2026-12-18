import type { plankPose } from "../library/forearmPlank/motion";
import { flattenForearm } from "./forearmSupport";
import type { Solid } from "./surface";
import { limbs } from "./limbs";
import { torso } from "./torso";

export function plankSolids(
  pose: ReturnType<typeof plankPose>,
  woman: boolean,
): Solid[] {
  const { floorY, center, pitch } = pose;
  const mat: Solid = {
    color: "var(--rubber)",
    rings: [-224, -221, -212, 206, 215, 218].map((z, i) => [
      [0, floorY - 2, z],
      [i === 0 || i === 5 ? 58 : i === 1 || i === 4 ? 66 : 69, 0, 0],
      [0, 2, 0],
    ]),
  };
  function supported(sign: -1 | 1) {
    const side = sign === 1 ? pose.right : pose.left;
    const parts = limbs(side, woman, sign, false, "relaxed", undefined, {
      shoeAngle: -Math.PI / 2,
    });
    flattenForearm(parts, sign, side, floorY, "z");
    return parts;
  }
  return [
    mat,
    ...torso(center, pitch, woman, "supine"),
    ...supported(-1),
    ...supported(1),
  ];
}
