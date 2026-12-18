import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "cable-lateral-raise",
  catalogOrder: 42,
  labOrder: 42,
  family: "shoulderAbduction",
  group: "shoulders",
  gear: "cable",
  supports: ["lowPulley", "singleHandle"],
  priorities: ["shoulders"],
  load: "stack",
  sideBasis: "arm",
  labels: {
    name: [
      "Отведение руки в сторону в кроссовере",
      "Single-arm cable lateral raise",
    ],
    phases: [
      ["Подъём", "Raising"],
      ["Опускание", "Lowering"],
    ],
    muscles: ["Средняя дельта", "Middle deltoid"],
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
  initialFraction: 0.72,
  views: {
    curve: "level",
    presets: presets(25),
    lab: {
      ...standardLab,
      angles: [0, 25, 90, 150],
      quick: [0, 25, 45, 90, 125, 150, 180],
      elevation: 6,
      closeUp: false,
    },
  },
} satisfies Manifest;
