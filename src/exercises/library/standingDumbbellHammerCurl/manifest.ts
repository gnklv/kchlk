import { type Manifest, standardViews, standardLab } from "../manifest";
export default {
  slug: "hammer-curl",
  catalogOrder: 28,
  labOrder: 28,
  family: "elbowFlexion",
  group: "arms",
  gear: "dumbbell",
  supports: [],
  priorities: ["arms"],
  load: "perDumbbell",
  labels: {
    name: ["Молотковые сгибания стоя", "Standing hammer curl"],
    phases: [
      ["Сгибание", "Flexion"],
      ["Разгибание", "Extension"],
    ],
    muscles: [
      "Бицепс, плечевая и плечелучевая",
      "Biceps, brachialis and brachioradialis",
    ],
  },
  roles: {
    primary: ["bicepsBrachii", "brachialis"],
    secondary: ["brachioradialis"],
    stabilizers: ["anteriorDeltoid"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.64,
  views: { curve: "level", presets: standardViews, lab: standardLab },
} satisfies Manifest;
