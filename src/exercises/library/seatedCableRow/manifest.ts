import { type Manifest, standardLab, preset, presets } from "../manifest";
export default {
  slug: "cable-row",
  catalogOrder: 8,
  labOrder: 8,
  family: "horizontalPull",
  group: "back",
  gear: "cable",
  supports: ["lowRowStation"],
  priorities: ["back"],
  load: "stack",
  labels: {
    name: ["Тяга горизонтального блока", "Seated cable row"],
    phases: [
      ["Тяга к животу", "Pull to abdomen"],
      ["Возврат", "Return"],
    ],
    muscles: ["Широчайшие и середина спины", "Lats and mid-back"],
  },
  roles: {
    primary: ["latissimusDorsi", "middleTrapezius", "rhomboids"],
    secondary: [
      "bicepsBrachii",
      "brachialis",
      "brachioradialis",
      "teresMajor",
      "posteriorDeltoid",
    ],
    stabilizers: ["rotatorCuff", "abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.64,
  views: {
    curve: "rear",
    tools: "row",
    presets: presets(125, preset(180, "Со спины", "Rear")),
    lab: {
      ...standardLab,
      angles: [0, 90, 125, 180],
      elevation: 7,
      quick: [0, 45, 90, 125, 145, 165, 180],
      closeUp: false,
    },
  },
} satisfies Manifest;
