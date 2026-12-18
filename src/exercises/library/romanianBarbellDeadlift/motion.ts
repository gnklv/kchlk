import { barbellHingeMovement } from "../../families/barbellHinge";
import { romanianPose } from "../../families/romanianHinge";
import {
  createRepetition,
  cosineEase,
  smoothStep,
} from "../../domain/repetition";
export { romanianPose };
export default barbellHingeMovement(
  createRepetition(
    { durationMs: 2600, ease: cosineEase },
    { durationMs: 1900, ease: smoothStep },
  ),
  romanianPose,
);
