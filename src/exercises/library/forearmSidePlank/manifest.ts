import { type Manifest, preset } from "../manifest";

export default {
  slug: "side-plank",
  catalogOrder: 46,
  labOrder: 46,
  family: "antiLateralFlexion",
  group: "core",
  gear: "bodyweight",
  supports: [],
  priorities: ["core"],
  load: "duration",
  sideBasis: "supportSide",
  labels: {
    name: ["Боковая планка на предплечье", "Forearm side plank"],
    phases: [
      ["Удержание", "Hold"],
      ["Удержание", "Hold"],
    ],
    muscles: ["Косые мышцы живота", "Obliques"],
  },
  roles: {
    primary: ["obliques"],
    secondary: ["gluteusMedius"],
    stabilizers: ["rectusAbdominis", "erectorSpinae", "serratusAnterior"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0,
  views: {
    curve: "freeRow",
    presets: [
      preset(75, "Под углом", "Angled"),
      preset(90, "Спереди", "Front"),
      preset(0, "От ног", "Foot end"),
      preset(180, "От головы", "Head end"),
    ],
    lab: {
      angles: [40, 75, 90, 125],
      quick: [0, 40, 75, 90, 125, 150, 180],
      elevation: 10,
      range: [0, 65],
      closeUp: false,
    },
  },
} satisfies Manifest;
