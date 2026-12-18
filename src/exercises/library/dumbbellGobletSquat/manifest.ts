import { type Manifest, presets, standardLab } from "../manifest";
export default {
  slug: "goblet-squat",
  catalogOrder: 24,
  labOrder: 24,
  family: "squat",
  group: "legs",
  gear: "dumbbell",
  supports: [],
  priorities: ["legs", "glutes"],
  load: "perDumbbell",
  labels: {
    name: ["Гоблет-присед с гантелью у груди", "Dumbbell goblet squat"],
    phases: [
      ["Опускание", "Lowering"],
      ["Подъём", "Rising"],
    ],
    muscles: ["Квадрицепсы и ягодицы", "Quadriceps and glutes"],
  },
  roles: {
    primary: ["quadriceps", "gluteusMaximus"],
    secondary: ["adductorMagnus"],
    stabilizers: ["erectorSpinae", "abdominals", "bicepsBrachii"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.75,
  views: {
    curve: "squat",
    presets: presets(55),
    lab: {
      ...standardLab,
      angles: [0, 35, 55, 90],
      quick: [0, 35, 55, 90, 125, 150, 180],
      closeUp: false,
    },
  },
} satisfies Manifest;
