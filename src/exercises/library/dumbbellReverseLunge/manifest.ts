import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "reverse-lunge",
  catalogOrder: 25,
  labOrder: 25,
  family: "lunge",
  group: "legs",
  gear: "dumbbell",
  supports: [],
  priorities: ["legs", "glutes"],
  load: "perDumbbell",
  sideBasis: "frontLeg",
  labels: {
    name: ["Выпады назад с гантелями", "Dumbbell reverse lunge"],
    phases: [
      ["Шаг назад и опускание", "Step back and lower"],
      ["Подъём и возврат", "Rise and return"],
    ],
    muscles: ["Квадрицепс и ягодицы", "Quadriceps and glutes"],
  },
  roles: {
    primary: ["quadriceps", "gluteusMaximus"],
    secondary: ["adductorMagnus"],
    stabilizers: ["gluteusMedius", "abdominals", "erectorSpinae"],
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
