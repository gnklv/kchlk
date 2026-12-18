import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "reverse-fly",
  catalogOrder: 41,
  labOrder: 41,
  family: "horizontalAbduction",
  group: "shoulders",
  gear: "machine",
  supports: ["reverseFlyStation"],
  priorities: ["shoulders", "back"],
  load: "stack",
  labels: {
    name: [
      "Разведение рук в тренажёре «Обратная бабочка»",
      "Seated reverse machine fly",
    ],
    phases: [
      ["Разведение", "Opening"],
      ["Возврат", "Return"],
    ],
    muscles: ["Задняя дельта", "Posterior deltoid"],
  },
  roles: {
    primary: ["posteriorDeltoid"],
    secondary: ["middleTrapezius", "rhomboids", "rotatorCuff"],
    stabilizers: ["abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.68,
  views: {
    curve: "legExtension",
    presets: presets(145),
    lab: {
      ...standardLab,
      angles: [90, 125, 145, 180],
      quick: [0, 45, 90, 125, 145, 165, 180],
      elevation: 15,
      range: [0, 90],
      closeUp: false,
    },
  },
} satisfies Manifest;
