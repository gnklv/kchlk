import { defineMovement } from "../../domain/defineMovement";
import { chestFlyPose, flyRepetition } from "../../families/chestFly";
export default defineMovement({
  repetition: flyRepetition,
  pose: (t, shape) => ({ fly: chestFlyPose("machine", t, shape) }),
  track: ({ fly }) => fly.right.grip,
});
