import { defineMovement } from "../../domain/defineMovement";
import {
  bilateralShoulderPress,
  shoulderPressRepetition,
} from "../../domain/shoulderPress";
import { lengths } from "../../domain/body";
import { uprightBench } from "../../equipment/dimensions";

export function shoulderPressPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const stance = 43;
  const kneeZ = Math.sqrt(lengths.thigh ** 2 - (stance - hipOffset) ** 2);
  return bilateralShoulderPress(progress, shoulderOffset, (sign) => ({
    hip: [sign * hipOffset, 0, 0],
    knee: [sign * stance, 0, kneeZ],
    ankle: [sign * stance, uprightBench.floorY + 17, kneeZ],
  }));
}
export default defineMovement({
  repetition: shoulderPressRepetition,
  pose: (t, shape) => ({ press: shoulderPressPose(t, shape) }),
  track: ({ press }) => press.right.grip,
});
