import { type Manifest, standardLab, preset, presets } from "../manifest";
export default {
  slug: "romanian-deadlift",
  catalogOrder: 7,
  labOrder: 7,
  family: "hinge",
  group: "legs",
  gear: "bar",
  supports: [],
  priorities: ["legs", "glutes"],
  load: "totalBarbell",
  labels: {
    name: ["Румынская становая тяга", "Romanian barbell deadlift"],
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
    tools: "deadlift",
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
