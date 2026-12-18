import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "assisted-pull-up",
  catalogOrder: 34,
  labOrder: 34,
  family: "verticalPull",
  group: "back",
  gear: "machine",
  supports: ["assistedPullUpStation"],
  priorities: ["back"],
  load: "assistance",
  labels: {
    name: [
      "Подтягивания в гравитроне нейтральным хватом",
      "Assisted neutral-grip pull-up",
    ],
    phases: [
      ["Подтягивание", "Pull up"],
      ["Опускание", "Lower"],
    ],
    muscles: ["Широчайшие", "Lats"],
  },
  roles: {
    primary: ["latissimusDorsi"],
    secondary: [
      "teresMajor",
      "posteriorDeltoid",
      "bicepsBrachii",
      "brachialis",
      "brachioradialis",
      "middleTrapezius",
    ],
    stabilizers: ["abdominals", "erectorSpinae", "rotatorCuff"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.64,
  views: {
    curve: "rear",
    presets: presets(145),
    lab: {
      ...standardLab,
      angles: [0, 90, 145, 165],
      quick: [0, 45, 70, 90, 125, 145, 165, 180],
      elevation: 7,
      closeUp: false,
    },
  },
} satisfies Manifest;
