import { type Manifest, standardLab, preset, presets } from "../manifest";
export default {
  slug: "deadlift",
  catalogOrder: 5,
  labOrder: 2,
  family: "hinge",
  group: "legs",
  gear: "bar",
  supports: [],
  priorities: ["legs", "glutes"],
  load: "totalBarbell",
  labels: {
    name: ["Классическая становая тяга", "Conventional barbell deadlift"],
    phases: [
      ["Подъём", "Lifting"],
      ["Опускание", "Lowering"],
    ],
    muscles: ["Ноги и спина", "Legs and back"],
  },
  roles: {
    primary: ["gluteusMaximus", "quadriceps", "hamstrings"],
    secondary: ["adductorMagnus"],
    stabilizers: ["erectorSpinae", "abdominals"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.32,
  views: {
    curve: "rear",
    tools: "deadlift",
    presets: presets(140, preset(180, "Со спины", "Rear")),
    lab: {
      ...standardLab,
      angles: [0, 90, 140, 180],
      elevation: 5,
      quick: [0, 35, 55, 90, 115, 140, 180],
      closeUp: false,
    },
  },
} satisfies Manifest;
