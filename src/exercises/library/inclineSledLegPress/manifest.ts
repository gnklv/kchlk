import { type Manifest, presets, standardLab } from "../manifest";
export default {
  slug: "leg-press",
  catalogOrder: 15,
  labOrder: 15,
  family: "legPress",
  group: "legs",
  gear: "machine",
  supports: ["sledStation"],
  priorities: ["legs", "glutes"],
  load: "plates",
  labels: {
    name: ["Жим ногами под 45°", "45° leg press"],
    phases: [
      ["Опускание", "Lowering"],
      ["Жим", "Press"],
    ],
    muscles: ["Квадрицепс и ягодицы", "Quadriceps and glutes"],
  },
  roles: {
    primary: ["quadriceps", "gluteusMaximus"],
    secondary: ["adductorMagnus"],
    stabilizers: ["abdominals"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.66,
  views: {
    curve: "sled",
    presets: presets(120),
    lab: {
      ...standardLab,
      angles: [35, 72, 90, 120],
      quick: [0, 35, 55, 72, 90, 120, 180],
      elevation: 12,
      closeUp: false,
    },
  },
} satisfies Manifest;
