import { type Manifest, standardViews, standardLab } from "../manifest";
export default {
  slug: "biceps",
  catalogOrder: 6,
  labOrder: 6,
  family: "elbowFlexion",
  group: "arms",
  gear: "dumbbell",
  supports: [],
  priorities: ["arms"],
  load: "perDumbbell",
  sideBasis: "arm",
  labels: {
    name: ["Сгибание руки с гантелью", "Dumbbell biceps curl"],
    phases: [
      ["Сгибание", "Flexion"],
      ["Разгибание", "Extension"],
    ],
    muscles: ["Бицепс", "Biceps"],
  },
  roles: {
    primary: ["bicepsBrachii", "brachialis"],
    secondary: ["brachioradialis"],
    stabilizers: ["anteriorDeltoid"],
  },
  preview: false,
  review: "pending",
  initialFraction: 0.64,
  views: { curve: "level", presets: standardViews, lab: standardLab },
} satisfies Manifest;
