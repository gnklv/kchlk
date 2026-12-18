import { type Manifest, presets, standardLab } from "../manifest";
export default {
  slug: "hack-squat",
  catalogOrder: 36,
  labOrder: 36,
  family: "squat",
  group: "legs",
  gear: "machine",
  supports: ["hackSquatStation"],
  priorities: ["legs", "glutes"],
  load: "plates",
  labels: {
    name: ["Гакк-приседания в тренажёре", "Plate-loaded hack squat"],
    phases: [
      ["Опускание", "Descent"],
      ["Подъём", "Ascent"],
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
  initialFraction: 0.76,
  views: {
    curve: "sled",
    presets: presets(72),
    lab: {
      ...standardLab,
      angles: [0, 45, 72, 90],
      quick: [0, 35, 45, 72, 90, 120, 180],
      elevation: 10,
      closeUp: false,
    },
  },
} satisfies Manifest;
