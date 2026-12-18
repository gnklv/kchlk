import type { Manifest } from "../manifest";
import { freeRowDefaults } from "../freeRowDefaults";
const defaults = freeRowDefaults(125);
export default {
  ...defaults,
  slug: "chest-supported-row",
  catalogOrder: 20,
  labOrder: 20,
  gear: "dumbbell",
  load: "perDumbbell",
  supports: ["inclineBench"],

  labels: {
    name: ["Тяга гантелей с упором грудью", "Chest-supported dumbbell row"],
    phases: [
      ["Тяга", "Pull"],
      ["Возврат", "Return"],
    ],
    muscles: ["Широчайшие и середина спины", "Lats and mid-back"],
  },
} satisfies Manifest;
