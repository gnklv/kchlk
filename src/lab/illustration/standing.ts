import {
  armToGrip,
  createTorso,
  lengths,
  type Side,
} from "../../exercises/domain/body";
import type { Point3 } from "../../exercises/domain/geometry";
import { getFigureProportions } from "../../exercises/domain/proportions";
import { limbs, type SidePose } from "./limbs";
import type { Solid } from "./surface";
import { torso } from "./torso";

export function standingSolids(woman: boolean): Solid[] {
  const { shoulderOffset, hipOffset, thighRadius } =
    getFigureProportions(woman);
  const center: Point3 = [0, 0, 0];
  const trunk = createTorso(center, 0, shoulderOffset);

  function stance(sign: Side): SidePose {
    const { clavicle, shoulder } = trunk.shoulderGirdle(sign);
    // Leave space beside the hips and a little slack for a relaxed elbow.
    const handX = hipOffset + thighRadius + 24;
    const reach = lengths.upperArm + lengths.elbowToGrip - 1.5;
    const drop = Math.sqrt(reach ** 2 - (handX - shoulderOffset) ** 2 - 7 ** 2);
    const grip: Point3 = [sign * handX, shoulder[1] - drop, 7];
    const arm = armToGrip(shoulder, grip, [sign * 0.2, 0, -1]);

    const hip: Point3 = [sign * hipOffset, 0, 0];
    const knee: Point3 = [
      sign * (hipOffset + 3),
      -Math.sqrt(lengths.thigh ** 2 - 3 ** 2 - 4 ** 2),
      4,
    ];
    const ankle: Point3 = [
      sign * (hipOffset + 6),
      knee[1] - Math.sqrt(lengths.shin ** 2 - 3 ** 2 - 4 ** 2),
      0,
    ];
    return { clavicle, shoulder, ...arm, hip, knee, ankle };
  }

  return [
    ...torso(center, 0, woman, true),
    ...limbs(stance(-1), woman, -1, false, false, "relaxed"),
    ...limbs(stance(1), woman, 1, false, false, "relaxed"),
  ];
}
