import { lowCablePose } from "../../families/lowCable";
import { defineMovement } from "../../domain/defineMovement";
import { dumbbellLateralRaiseRepetition } from "../../domain/dumbbellLateralRaise";
export default defineMovement({
  repetition: dumbbellLateralRaiseRepetition,
  pose: (t, shape) => ({ lowCable: lowCablePose("arm", t, shape) }),
  track: ({ lowCable }) => lowCable.right.tip,
});
