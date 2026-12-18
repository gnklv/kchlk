import { defineMovement } from "../../domain/defineMovement";
import {
  conventionalBarbellDeadliftRepetition,
  getConventionalBarbellDeadliftPose,
} from "../../domain/conventionalBarbellDeadlift";
export default defineMovement({
  repetition: conventionalBarbellDeadliftRepetition,
  pose: (t, shape) => ({
    deadlift: getConventionalBarbellDeadliftPose(t, shape),
  }),
  track: ({ deadlift }) => deadlift.right.tip,
});
