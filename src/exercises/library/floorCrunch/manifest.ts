import { type Manifest, standardLab, presets, preset } from "../manifest";

export default {
  slug: "crunch",
  catalogOrder: 16,
  labOrder: 16,
  family: "trunkFlexion",
  group: "core",
  gear: "bodyweight",
  supports: [],
  priorities: ["core"],
  load: "bodyweight",
  labels: {
    name: ["Скручивания на полу", "Floor crunch"],
    phases: [
      ["Скручивание", "Curl up"],
      ["Возврат", "Lower"],
    ],
    muscles: ["Прямая мышца живота", "Rectus abdominis"],
  },
  roles: {
    primary: ["rectusAbdominis"],
    secondary: ["obliques"],
    stabilizers: [],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.38,
  views: {
    curve: "crunch",
    presets: presets(
      70,
      preset(180, "От головы", "Head end"),
      preset(0, "От ног", "Foot end"),
    ),
    lab: {
      ...standardLab,
      angles: [40, 70, 90, 125],
      quick: [0, 40, 70, 90, 125, 150, 180],
      elevation: 40,
      range: [0, 65],
      closeUp: false,
    },
  },
} satisfies Manifest;
