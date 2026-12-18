import type { Manifest } from "../manifest";
import { freeRowDefaults } from "../freeRowDefaults";
const defaults = freeRowDefaults(125);
export default {
  ...defaults,
  slug: "barbell-row",
  catalogOrder: 22,
  labOrder: 22,
  gear: "bar",
  load: "totalBarbell",
  supports: [],
  roles: {
    ...defaults.roles,
    stabilizers: [
      ...defaults.roles.stabilizers,
      "gluteusMaximus",
      "hamstrings",
    ],
  },
  labels: {
    name: ["Тяга штанги в наклоне", "Bent-over barbell row"],
    phases: [
      ["Тяга", "Pull"],
      ["Возврат", "Return"],
    ],
    muscles: ["Широчайшие и середина спины", "Lats and mid-back"],
  },
} satisfies Manifest;
