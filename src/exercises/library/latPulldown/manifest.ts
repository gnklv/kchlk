import { type Manifest, standardLab, preset, presets } from "../manifest";
export default {
  slug: "pulldown",
  catalogOrder: 3,
  labOrder: 3,
  family: "verticalPull",
  group: "back",
  gear: "cable",
  supports: ["pulldownStation"],
  priorities: ["back"],
  load: "stack",
  labels: {
    name: ["Тяга верхнего блока", "Lat pulldown"],
    phases: [
      ["Тяга к груди", "Pull to chest"],
      ["Возврат", "Return"],
    ],
    muscles: ["Широчайшие", "Lats"],
  },
  roles: {
    primary: ["latissimusDorsi"],
    secondary: [
      "bicepsBrachii",
      "brachialis",
      "brachioradialis",
      "teresMajor",
      "posteriorDeltoid",
      "middleTrapezius",
    ],
    stabilizers: ["rotatorCuff", "abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.64,
  views: {
    curve: "rear",
    tools: "pulldown",
    presets: presets(165, preset(180, "Со спины", "Rear")),
    lab: {
      ...standardLab,
      angles: [0, 90, 165, 180],
      elevation: 7,
      quick: [0, 45, 90, 120, 145, 165, 180],
      closeUp: false,
    },
  },
} satisfies Manifest;
