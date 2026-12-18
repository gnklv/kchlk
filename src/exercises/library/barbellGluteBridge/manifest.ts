import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "glute-bridge",
  catalogOrder: 37,
  labOrder: 37,
  family: "supportedHipExtension",
  group: "legs",
  gear: "bar",
  supports: ["barPad"],
  priorities: ["legs", "glutes"],
  load: "totalBarbell",
  labels: {
    name: ["Ягодичный мост со штангой с пола", "Barbell glute bridge"],
    phases: [
      ["Подъём таза", "Hip extension"],
      ["Опускание", "Lowering"],
    ],
    muscles: ["Большая ягодичная мышца", "Gluteus maximus"],
  },
  roles: {
    primary: ["gluteusMaximus"],
    secondary: ["hamstrings", "adductorMagnus"],
    stabilizers: ["abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.82,
  views: {
    curve: "thrust",
    tools: "thrust",
    presets: presets(117),
    lab: {
      ...standardLab,
      angles: [0, 65, 90, 117],
      quick: [0, 45, 65, 90, 117, 140, 180],
      elevation: 7,
      closeUp: false,
    },
  },
} satisfies Manifest;
