import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "leg-extension",
  catalogOrder: 12,
  labOrder: 12,
  family: "kneeExtension",
  group: "legs",
  gear: "machine",
  supports: ["legExtensionStation"],
  priorities: ["legs"],
  load: "stack",
  labels: {
    name: ["Разгибание ног в тренажёре", "Seated machine leg extension"],
    phases: [
      ["Разгибание", "Extension"],
      ["Возврат", "Return"],
    ],
    muscles: ["Квадрицепс", "Quadriceps"],
  },
  roles: {
    primary: ["quadriceps"],
    secondary: [],
    stabilizers: ["abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.56,
  views: {
    curve: "legExtension",
    presets: presets(60),
    lab: {
      ...standardLab,
      angles: [0, 35, 60, 90],
      quick: [0, 35, 60, 75, 90, 120, 180],
      elevation: 12,
      closeUp: false,
    },
  },
} satisfies Manifest;
