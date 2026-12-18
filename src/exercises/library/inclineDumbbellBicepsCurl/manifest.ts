import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "incline-curl",
  catalogOrder: 43,
  labOrder: 43,
  family: "elbowFlexion",
  group: "arms",
  gear: "dumbbell",
  supports: ["inclineBench"],
  priorities: ["arms"],
  load: "perDumbbell",
  labels: {
    name: [
      "Сгибание рук с гантелями на наклонной скамье",
      "Incline dumbbell curl",
    ],
    phases: [
      ["Сгибание", "Flexion"],
      ["Разгибание", "Extension"],
    ],
    muscles: ["Бицепс и плечевая мышца", "Biceps and brachialis"],
  },
  roles: {
    primary: ["bicepsBrachii", "brachialis"],
    secondary: ["brachioradialis"],
    stabilizers: ["anteriorDeltoid", "rotatorCuff"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.64,
  views: {
    curve: "level",
    presets: presets(62),
    lab: {
      ...standardLab,
      angles: [0, 45, 62, 90],
      quick: [0, 35, 62, 90, 120, 155, 180],
      closeUp: false,
    },
  },
} satisfies Manifest;
