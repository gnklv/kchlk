import type { straightArmPose } from "../library/straightArmCablePulldown/motion";
import { limbs } from "./limbs";
import { torso } from "./torso";
import { straightBar } from "./cableStation";
export function straightArmSolids(
  pose: ReturnType<typeof straightArmPose>,
  woman: boolean,
) {
  const { center, pitch, left, right, floorY } = pose;
  return [
    ...torso(center, pitch, woman, "deadlift"),
    ...limbs(left, woman, -1, false, "grip", undefined, { floorY }),
    ...limbs(right, woman, 1, false, "grip", undefined, { floorY }),
    ...straightBar(pose),
  ];
}
