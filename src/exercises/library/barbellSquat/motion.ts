import { defineMovement } from "../../domain/defineMovement";
import { getSquatDynamics } from "../../domain/squatDynamics";
import {
  barbellSquatRepetition,
  getBarbellSquatPose,
} from "../../domain/barbellSquat";
export default defineMovement({
  repetition: barbellSquatRepetition,
  pose: (t, shape) => ({ pose: getBarbellSquatPose(t, shape) }),
  track: ({ pose }) => pose.right.tip,
  dynamics: ({ pose }, returning, shape) =>
    getSquatDynamics(pose, returning, shape),
});
