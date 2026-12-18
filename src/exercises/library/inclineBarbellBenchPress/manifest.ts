import type { Manifest } from "../manifest";
import { benchDefaults, inclineViews } from "../benchDefaults";
export default {
  ...benchDefaults,
  views: inclineViews,
  slug: "incline-bench",
  catalogOrder: 18,
  labOrder: 18,
  gear: "bar",
  load: "totalBarbell",
  supports: ["inclineBench", "rack"],
  labels: {
    ...benchDefaults.labels,
    name: ["Жим штанги на наклонной скамье", "Incline barbell bench press"],
  },
} satisfies Manifest;
