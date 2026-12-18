import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "overhead-rope-extension",
  catalogOrder: 44,
  labOrder: 44,
  family: "elbowExtension",
  group: "arms",
  gear: "cable",
  supports: ["lowPulley", "rope"],
  priorities: ["arms"],
  load: "stack",
  labels: {
    name: [
      "Разгибание рук с канатом из-за головы",
      "Overhead rope triceps extension",
    ],
    phases: [
      ["Разгибание", "Extension"],
      ["Возврат", "Return"],
    ],
    muscles: ["Трицепс", "Triceps"],
  },
  roles: {
    primary: ["tricepsBrachii"],
    secondary: ["anconeus"],
    stabilizers: ["rotatorCuff", "abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.55,
  views: {
    curve: "level",
    presets: presets(55),
    lab: {
      ...standardLab,
      angles: [0, 55, 90, 120],
      quick: [0, 55, 70, 90, 120, 145, 165, 180],
      elevation: 0,
      closeUp: false,
    },
  },
} satisfies Manifest;
