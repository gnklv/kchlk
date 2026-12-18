import { defineMovement } from "../../domain/defineMovement";
import {
  getBarbellBenchPressPose,
  benchRepetition,
} from "../../families/benchPress";
export default defineMovement({
  repetition: benchRepetition,
  pose: (t, shape) => ({
    bench: getBarbellBenchPressPose(t, shape, "incline"),
  }),
  track: ({ bench }) => bench.right.tip,
});
