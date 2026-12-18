import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "cable-hip-abduction",
  catalogOrder: 38,
  labOrder: 38,
  family: "hipAbduction",
  group: "legs",
  gear: "cable",
  supports: ["lowPulley", "ankleCuff"],
  priorities: ["glutes", "legs"],
  load: "stack",
  sideBasis: "leg",
  labels: {
    name: [
      "Отведение ноги в сторону в кроссовере",
      "Standing cable hip abduction",
    ],
    phases: [
      ["Отведение", "Abduction"],
      ["Возврат", "Return"],
    ],
    muscles: ["Средняя и малая ягодичные", "Gluteus medius and minimus"],
  },
  roles: {
    primary: ["gluteusMedius", "gluteusMinimus"],
    secondary: ["tensorFasciaeLatae"],
    stabilizers: ["abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.78,
  views: {
    curve: "level",
    presets: presets(150),
    lab: {
      ...standardLab,
      angles: [0, 90, 150, 180],
      quick: [0, 25, 45, 90, 125, 150, 180],
      elevation: 4,
      closeUp: false,
    },
  },
} satisfies Manifest;
