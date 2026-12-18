import { defineMovement } from "../../domain/defineMovement";
import {
  getDumbbellBenchPressPose,
  benchRepetition,
} from "../../families/benchPress";
export default defineMovement({
  repetition: benchRepetition,
  pose: (t, shape) => ({
    bench: getDumbbellBenchPressPose(t, shape, "incline"),
  }),
  track: ({ bench }) => bench.right.tip,
});
