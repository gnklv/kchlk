import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "lateral-raise",
  catalogOrder: 4,
  labOrder: 4,
  family: "shoulderAbduction",
  group: "shoulders",
  gear: "dumbbell",
  supports: [],
  priorities: ["shoulders"],
  load: "perDumbbell",
  labels: {
    name: ["Разведение гантелей стоя", "Standing dumbbell lateral raise"],
    phases: [
      ["Подъём", "Raising"],
      ["Опускание", "Lowering"],
    ],
    muscles: ["Средние дельты", "Middle deltoids"],
  },
  roles: {
    primary: ["middleDeltoid"],
    secondary: [
      "supraspinatus",
      "anteriorDeltoid",
      "serratusAnterior",
      "trapezius",
    ],
    stabilizers: ["remainingCuff", "abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.64,
  views: {
    curve: "raise",
    tools: "raise",
    presets: presets(20),
    lab: {
      ...standardLab,
      angles: [0, 90, 20, 180],
      elevation: 11,
      closeUp: false,
    },
  },
} satisfies Manifest;
