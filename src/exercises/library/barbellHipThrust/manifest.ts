import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "hip-thrust",
  catalogOrder: 9,
  labOrder: 9,
  family: "supportedHipExtension",
  group: "legs",
  gear: "bar",
  supports: ["flatBench", "barPad"],
  priorities: ["legs", "glutes"],
  load: "totalBarbell",
  labels: {
    name: ["Ягодичный мост со штангой на скамье", "Barbell hip thrust"],
    phases: [
      ["Подъём таза", "Hip extension"],
      ["Опускание", "Lowering"],
    ],
    muscles: ["Большая ягодичная мышца", "Gluteus maximus"],
  },
  roles: {
    primary: ["gluteusMaximus"],
    secondary: ["hamstrings", "quadriceps", "adductorMagnus"],
    stabilizers: ["abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.62,
  views: {
    curve: "thrust",
    tools: "thrust",
    presets: presets(110),
    lab: {
      ...standardLab,
      angles: [0, 65, 110, 90],
      quick: [0, 45, 65, 90, 110, 125, 180],
      elevation: 6,
      closeUp: false,
    },
  },
} satisfies Manifest;
