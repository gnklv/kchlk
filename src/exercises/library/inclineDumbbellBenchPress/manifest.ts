import type { Manifest } from "../manifest";
import { benchDefaults, inclineViews } from "../benchDefaults";
export default {
  ...benchDefaults,
  views: inclineViews,
  slug: "incline-dumbbell-bench",
  catalogOrder: 19,
  labOrder: 19,
  gear: "dumbbell",
  load: "perDumbbell",
  supports: ["inclineBench"],
  labels: {
    ...benchDefaults.labels,
    name: ["Жим гантелей на наклонной скамье", "Incline dumbbell bench press"],
  },
} satisfies Manifest;
