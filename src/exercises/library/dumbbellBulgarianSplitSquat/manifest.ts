import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "bulgarian-split-squat",
  catalogOrder: 26,
  labOrder: 26,
  family: "lunge",
  group: "legs",
  gear: "dumbbell",
  supports: ["flatBench"],
  priorities: ["legs", "glutes"],
  load: "perDumbbell",
  sideBasis: "frontLeg",
  labels: {
    name: [
      "Болгарские приседания с гантелями",
      "Dumbbell Bulgarian split squat",
    ],
    phases: [
      ["Опускание", "Lower"],
      ["Подъём", "Rise"],
    ],
    muscles: ["Квадрицепс и ягодицы", "Quadriceps and glutes"],
  },
  roles: {
    primary: ["quadriceps", "gluteusMaximus"],
    secondary: ["adductorMagnus"],
    stabilizers: ["abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.8,
  views: {
    curve: "lunge",
    presets: presets(100),
    lab: {
      ...standardLab,
      angles: [0, 65, 100, 135],
      quick: [0, 45, 65, 90, 100, 135, 180],
      elevation: 10,
      closeUp: false,
    },
  },
} satisfies Manifest;
