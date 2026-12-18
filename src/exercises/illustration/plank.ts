import type { plankPose } from "../library/forearmPlank/motion";
import type { Ring, Solid } from "./surface";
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
    const { elbow, grip } = side;
    const size = (elbow[1] - floorY) / 10;
    // Flatten the underside of both forearms and the extended palms on the mat.
    function pad(z: number, w: number, d: number): Ring {
      return [
        [elbow[0], floorY + d * size, z],
        [w * size, 0, 0],
        [0, d * size, 0],
      ];
    }
    const parts = limbs(side, woman, sign, false, "relaxed", undefined, {
      shoeAngle: -Math.PI / 2,
    });
    for (const part of parts) {
      if (part.group === "forearm" + sign)
        part.rings = [
          pad(elbow[2] - 8, 3, 4),
          pad(elbow[2], 9.6, 10),
          pad(elbow[2] + 13, 11, 10.6),
          pad(elbow[2] + 29, 9.5, 9),
          pad(elbow[2] + 50, 7.3, 6.6),
          pad(grip[2] - 10, 6.7, 5.3),
          pad(grip[2], 5, 4),
        ];
      if (part.group === "hand" + sign)
        part.rings = [
          pad(grip[2] - 12, 6, 5),
          pad(grip[2] - 3, 9, 4.5),
          pad(grip[2], 9, 4),
          pad(grip[2] + 13, 8, 3),
          pad(grip[2] + 20, 3, 1.5),
        ];
    }
    return parts;
  }
  return [
    mat,
    ...torso(center, pitch, woman, "supine"),
    ...supported(-1),
    ...supported(1),
  ];
}
