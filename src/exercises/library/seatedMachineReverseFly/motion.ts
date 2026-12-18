import { defineMovement } from "../../domain/defineMovement";
import { chestFlyPose, flyRepetition } from "../../families/chestFly";
export default defineMovement({
  repetition: flyRepetition,
  pose(progress, shape) {
    const seated = chestFlyPose("machine", 1 - progress, shape);
    return {
      reverseFly: { ...seated, progress },
    };
  },
  track: ({ reverseFly }) => reverseFly.right.grip,
});
