import type { Manifest } from "../manifest";
import { freeRowDefaults } from "../freeRowDefaults";
const defaults = freeRowDefaults(100);
export default {
  ...defaults,
  slug: "single-arm-row",
  catalogOrder: 21,
  labOrder: 21,
  gear: "dumbbell",
  load: "perDumbbell",
  supports: ["flatBench"],
  sideRequired: true,
  labels: {
    name: ["Тяга гантели одной рукой", "Single-arm dumbbell row"],
    phases: [
      ["Тяга", "Pull"],
      ["Возврат", "Return"],
    ],
    muscles: ["Широчайшие и середина спины", "Lats and mid-back"],
  },
} satisfies Manifest;
