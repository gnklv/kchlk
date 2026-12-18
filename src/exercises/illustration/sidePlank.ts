import type { sidePlankPose } from "../library/forearmSidePlank/motion";
import { sidePlankTrunk } from "../library/forearmSidePlank/frames";
import type { Camera } from "../presentation/projection";
import { projectObliques } from "./abdominalMuscles";
import { flattenForearm } from "./forearmSupport";
import { limbs } from "./limbs";
import { torso } from "./torso";
import type { Solid } from "./surface";

export function sidePlankSolids(
  pose: ReturnType<typeof sidePlankPose>,
  woman: boolean,
): Solid[] {
  const { floorY, local } = pose;
  const mat: Solid = {
    color: "var(--rubber)",
    rings: [-218, -215, -206, 208, 217, 220].map((z, i) => [
      [26, floorY - 2, z],
      [i === 0 || i === 5 ? 68 : i === 1 || i === 4 ? 76 : 79, 0, 0],
      [0, 2, 0],
    ]),
  };
  const feet = { shoeAngle: 0, shoeYaw: 0 };
  const body = [
    ...torso(pose.center, 0, woman, "supine"),
    ...limbs(local.left, woman, -1, false, "relaxed", undefined, feet),
    ...limbs(local.right, woman, 1, false, "relaxed", undefined, feet),
  ];
  const { point, direction } = sidePlankTrunk(pose);
  for (const part of body)
    part.rings = part.rings.map(([p, w, d]) => [
      point(...p),
      direction(...w),
      direction(...d),
    ]);
  flattenForearm(body, 1, pose.right, floorY, "x");
  return [mat, ...body];
}

export function projectSidePlankMuscles(parts: Solid[], camera: Camera) {
  return projectObliques(parts, camera).map((layer) => ({
    ...layer,
    opacity: layer.key === "oblique1" ? 0.96 : 0.65,
  }));
}
