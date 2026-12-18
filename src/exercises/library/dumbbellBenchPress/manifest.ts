import type { Manifest } from "../manifest";
import { benchDefaults } from "../benchDefaults";
export default {
  ...benchDefaults,
  slug: "dumbbell-bench",
  catalogOrder: 17,
  labOrder: 17,
  gear: "dumbbell",
  load: "perDumbbell",
  supports: ["flatBench"],
  labels: {
    ...benchDefaults.labels,
    name: ["Жим гантелей лёжа", "Dumbbell bench press"],
  },
} satisfies Manifest;
