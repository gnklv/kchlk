import { barbellHingeMovement } from "../../families/barbellHinge";
import {
  conventionalBarbellDeadliftRepetition,
  getConventionalBarbellDeadliftPose,
} from "../../domain/conventionalBarbellDeadlift";
export default barbellHingeMovement(
  conventionalBarbellDeadliftRepetition,
  getConventionalBarbellDeadliftPose,
);
