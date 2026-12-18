import { type Manifest, standardLab, presets, preset } from "../manifest";
export default {
  slug: "french-press",
  catalogOrder: 45,
  labOrder: 45,
  family: "elbowExtension",
  group: "arms",
  gear: "bar",
  supports: ["flatBench", "ezBar"],
  priorities: ["arms"],
  load: "totalBarbell",
  labels: {
    name: [
      "Французский жим лёжа с EZ-грифом",
      "Lying EZ-bar triceps extension",
    ],
    phases: [
      ["Сгибание", "Lowering"],
      ["Разгибание", "Extension"],
    ],
    muscles: ["Трицепс", "Triceps"],
  },
  roles: {
    primary: ["tricepsBrachii"],
    secondary: ["anconeus"],
    stabilizers: ["rotatorCuff"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.42,
  views: {
    curve: "bench",
    presets: presets(
      60,
      preset(180, "От головы", "Head end"),
      preset(0, "Сверху", "Overhead"),
    ),
    lab: {
      ...standardLab,
      angles: [0, 60, 90, 180],
      quick: [0, 30, 60, 90, 115, 155, 180],
      elevation: 20,
      range: [0, 90],
      closeUp: false,
    },
  },
} satisfies Manifest;
