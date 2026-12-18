import { type Manifest, presets, standardLab } from "../manifest";
export default {
  slug: "barbell-curl",
  catalogOrder: 29,
  labOrder: 29,
  family: "elbowFlexion",
  group: "arms",
  gear: "bar",
  supports: [],
  priorities: ["arms"],
  load: "totalBarbell",
  labels: {
    name: ["Сгибание рук со штангой стоя", "Standing barbell curl"],
    phases: [
      ["Сгибание", "Flexion"],
      ["Разгибание", "Extension"],
    ],
    muscles: ["Бицепс и плечевая мышца", "Biceps and brachialis"],
  },
  roles: {
    primary: ["bicepsBrachii", "brachialis"],
    secondary: ["brachioradialis"],
    stabilizers: ["anteriorDeltoid"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.64,
  views: {
    curve: "level",
    presets: presets(55),
    lab: {
      ...standardLab,
      angles: [0, 35, 55, 90],
      quick: [0, 20, 35, 55, 70, 90, 135, 180],
    },
  },
} satisfies Manifest;
