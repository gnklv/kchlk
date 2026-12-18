import { type Manifest, standardLab, presets, preset } from "../manifest";
export default {
  slug: "leg-curl",
  catalogOrder: 13,
  labOrder: 13,
  family: "kneeFlexion",
  group: "legs",
  gear: "machine",
  supports: ["curlStation"],
  priorities: ["legs"],
  load: "stack",
  labels: {
    name: ["Сгибание ног лёжа в тренажёре", "Lying machine leg curl"],
    phases: [
      ["Сгибание", "Curl"],
      ["Возврат", "Return"],
    ],
    muscles: ["Задняя поверхность бедра", "Hamstrings"],
  },
  roles: {
    primary: ["hamstrings"],
    secondary: ["gastrocnemius"],
    stabilizers: ["abdominals"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.56,
  views: {
    curve: "legCurl",
    presets: presets(
      115,
      preset(180, "От ног", "Foot end"),
      preset(0, "От головы", "Head end"),
    ),
    lab: {
      ...standardLab,
      angles: [75, 90, 115, 145],
      quick: [0, 45, 75, 90, 115, 145, 180],
      elevation: 20,
      range: [0, 60],
      closeUp: false,
    },
  },
} satisfies Manifest;
