import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "machine-fly",
  catalogOrder: 33,
  labOrder: 33,
  family: "horizontalAdduction",
  group: "chest",
  gear: "machine",
  supports: ["chestFlyStation"],
  priorities: ["chest"],
  load: "stack",
  labels: {
    name: ["Сведение рук в тренажёре «Бабочка»", "Seated machine chest fly"],
    phases: [
      ["Сведение", "Closing"],
      ["Разведение", "Opening"],
    ],
    muscles: ["Большая грудная мышца", "Pectoralis major"],
  },
  roles: {
    primary: ["pectoralisMajor"],
    secondary: ["anteriorDeltoid"],
    stabilizers: ["rotatorCuff", "bicepsBrachii"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.42,
  views: {
    curve: "legExtension",
    presets: presets(35),
    lab: {
      ...standardLab,
      angles: [0, 90, 35, 120],
      quick: [0, 20, 35, 60, 90, 120, 180],
      elevation: 16,
      range: [0, 90],
      closeUp: false,
    },
  },
} satisfies Manifest;
