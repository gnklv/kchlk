import { defineMovement } from "../../domain/defineMovement";
import {
  getLatPulldownPose,
  latPulldownRepetition,
} from "../../domain/latPulldown";
export default defineMovement({
  repetition: latPulldownRepetition,
  pose: (t, shape) => ({ pulldown: getLatPulldownPose(t, shape) }),
  track: ({ pulldown }) => pulldown.right.tip,
});
