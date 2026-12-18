import { type Manifest, presets, standardLab } from "../manifest";
export default {
  slug: "pull-up",
  catalogOrder: 23,
  labOrder: 23,
  family: "verticalPull",
  group: "back",
  gear: "pullUpBar",
  supports: ["pullUpBar"],
  priorities: ["back"],
  load: "bodyweight",
  labels: {
    name: ["Подтягивания прямым хватом", "Pronated pull-up"],
    phases: [
      ["Подтягивание", "Pull up"],
      ["Опускание", "Lower"],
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
  initialFraction: 0.69,
  views: {
    curve: "rear",
    presets: presets(165),
    lab: {
      ...standardLab,
      angles: [0, 90, 165, 180],
      quick: [0, 45, 70, 90, 125, 145, 165, 180],
      closeUp: false,
      elevation: 7,
    },
  },
} satisfies Manifest;
