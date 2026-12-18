import { lowCablePose } from "../../families/lowCable";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1550, ease: cosineEase },
    { durationMs: 1900, ease: smoothStep },
  ),
  pose: (t, shape) => ({ lowCable: lowCablePose("hip", t, shape) }),
  track: ({ lowCable }) => lowCable.right.tip,
});
