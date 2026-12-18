import { defineMovement } from "../../domain/defineMovement";
import {
  getDumbbellLateralRaisePose,
  dumbbellLateralRaiseRepetition,
} from "../../domain/dumbbellLateralRaise";
export default defineMovement({
  repetition: dumbbellLateralRaiseRepetition,
  pose: (t, shape) => ({ raise: getDumbbellLateralRaisePose(t, shape) }),
  track: ({ raise }) => raise.right.grip,
});
