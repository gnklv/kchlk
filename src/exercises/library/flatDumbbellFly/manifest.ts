import { type Manifest, standardLab, presets, preset } from "../manifest";
export default {
  slug: "dumbbell-fly",
  catalogOrder: 32,
  labOrder: 32,
  family: "horizontalAdduction",
  group: "chest",
  gear: "dumbbell",
  supports: ["flatBench"],
  priorities: ["chest"],
  load: "perDumbbell",
  labels: {
    name: ["Разведение гантелей лёжа", "Flat dumbbell fly"],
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
    curve: "bench",
    presets: presets(
      155,
      preset(180, "От головы", "Head end"),
      preset(0, "Сверху", "Overhead"),
    ),
    lab: {
      ...standardLab,
      angles: [0, 90, 155, 180],
      quick: [0, 30, 60, 90, 120, 155, 180],
      elevation: 20,
      range: [0, 90],
      closeUp: false,
    },
  },
} satisfies Manifest;
