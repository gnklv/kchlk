import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "straight-arm-pulldown",
  catalogOrder: 35,
  labOrder: 35,
  family: "shoulderExtension",
  group: "back",
  gear: "cable",
  supports: ["highPulley", "straightBar"],
  priorities: ["back"],
  load: "stack",
  labels: {
    name: ["Тяга верхнего блока прямыми руками", "Straight-arm cable pulldown"],
    phases: [
      ["Тяга к бёдрам", "Pull to thighs"],
      ["Возврат", "Return"],
    ],
    muscles: ["Широчайшие", "Lats"],
  },
  roles: {
    primary: ["latissimusDorsi"],
    secondary: ["teresMajor", "posteriorDeltoid"],
    stabilizers: [
      "abdominals",
      "erectorSpinae",
      "rotatorCuff",
      "tricepsBrachii",
    ],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.64,
  views: {
    curve: "level",
    presets: presets(125),
    lab: {
      ...standardLab,
      angles: [0, 90, 125, 165],
      quick: [0, 45, 70, 90, 125, 145, 165, 180],
      elevation: 0,
      closeUp: false,
    },
  },
} satisfies Manifest;
