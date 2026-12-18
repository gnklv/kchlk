import { defineMovement } from "../../domain/defineMovement";
import {
  getDumbbellBenchPressPose,
  benchRepetition,
} from "../../families/benchPress";
export default defineMovement({
  repetition: benchRepetition,
  pose: (t, shape) => ({ bench: getDumbbellBenchPressPose(t, shape, "flat") }),
  track: ({ bench }) => bench.right.tip,
});
