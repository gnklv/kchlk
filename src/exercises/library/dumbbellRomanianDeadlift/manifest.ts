import { type Manifest, standardLab, preset, presets } from "../manifest";
export default {
  slug: "dumbbell-rdl",
  catalogOrder: 39,
  labOrder: 39,
  family: "hinge",
  group: "legs",
  gear: "dumbbell",
  supports: [],
  priorities: ["legs", "glutes"],
  load: "perDumbbell",
  labels: {
    name: ["Румынская тяга с гантелями", "Dumbbell Romanian deadlift"],
    phases: [
      ["Опускание", "Lowering"],
      ["Подъём", "Lifting"],
    ],
    muscles: ["Задняя поверхность бедра и ягодицы", "Hamstrings and glutes"],
  },
  roles: {
    primary: ["hamstrings", "gluteusMaximus"],
    secondary: ["adductorMagnus"],
    stabilizers: ["erectorSpinae", "abdominals"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.7,
  views: {
    curve: "rear",

    presets: presets(115, preset(180, "Со спины", "Rear")),
    lab: {
      ...standardLab,
      angles: [0, 90, 115, 180],
      elevation: 5,
      quick: [0, 35, 55, 90, 115, 140, 180],
      closeUp: false,
    },
  },
} satisfies Manifest;
