import { defineMovement } from "../../domain/defineMovement";
import {
  getBarbellBenchPressPose,
  barbellBenchPressRepetition,
} from "../../domain/barbellBenchPress";
export default defineMovement({
  repetition: barbellBenchPressRepetition,
  pose: (t, shape) => ({ bench: getBarbellBenchPressPose(t, shape) }),
  track: ({ bench }) => bench.right.tip,
});
