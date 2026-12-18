import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "seated-leg-curl",
  catalogOrder: 27,
  labOrder: 27,
  family: "kneeFlexion",
  group: "legs",
  gear: "machine",
  supports: ["seatedCurlStation"],
  priorities: ["legs"],
  load: "stack",
  labels: {
    name: ["Сгибание ног сидя в тренажёре", "Seated machine leg curl"],
    phases: [
      ["Сгибание", "Curl"],
      ["Возврат", "Return"],
    ],
    muscles: ["Задняя поверхность бедра", "Hamstrings"],
  },
  roles: {
    primary: ["hamstrings"],
    secondary: ["gastrocnemius"],
    stabilizers: ["abdominals"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.56,
  views: {
    curve: "legExtension",
    presets: presets(75),
    lab: {
      ...standardLab,
      angles: [45, 75, 90, 120],
      quick: [0, 45, 60, 75, 90, 120, 180],
      elevation: 12,
      closeUp: false,
    },
  },
} satisfies Manifest;
