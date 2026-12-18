import type { Manifest } from "../manifest";
import { benchDefaults } from "../benchDefaults";
export default {
  ...benchDefaults,
  slug: "bench",
  catalogOrder: 1,
  labOrder: 1,
  gear: "bar",
  supports: ["flatBench", "rack"],
  load: "totalBarbell",
  labels: {
    ...benchDefaults.labels,
    name: ["Жим штанги лёжа", "Barbell bench press"],
  },
} satisfies Manifest;
