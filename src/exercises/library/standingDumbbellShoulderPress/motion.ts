import { defineMovement } from "../../domain/defineMovement";
import {
  bilateralShoulderPress,
  shoulderPressRepetition,
} from "../../domain/shoulderPress";
import { standingLeg } from "../../domain/body";

export default defineMovement({
  repetition: shoulderPressRepetition,
  pose: (t, { shoulderOffset, hipOffset }) => ({
    standingPress: bilateralShoulderPress(t, shoulderOffset, (sign) =>
      standingLeg(sign, hipOffset),
    ),
  }),
  track: ({ standingPress }) => standingPress.right.grip,
});
