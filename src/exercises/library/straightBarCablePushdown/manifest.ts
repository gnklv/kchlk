import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "triceps-pushdown",
  catalogOrder: 11,
  labOrder: 11,
  family: "elbowExtension",
  group: "arms",
  gear: "cable",
  supports: ["highPulley", "straightBar"],
  priorities: ["arms"],
  load: "stack",
  labels: {
    name: ["Разгибание рук на верхнем блоке", "Straight-bar cable pushdown"],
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
    presets: presets(120),
    lab: {
      ...standardLab,
      angles: [0, 90, 120, 165],
      quick: [0, 45, 70, 90, 120, 145, 165, 180],
      elevation: 0,
      closeUp: false,
    },
  },
} satisfies Manifest;
