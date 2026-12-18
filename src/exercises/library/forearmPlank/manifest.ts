import { type Manifest, standardLab, presets, preset } from "../manifest";

export default {
  slug: "plank",
  catalogOrder: 31,
  labOrder: 31,
  family: "antiExtension",
  group: "core",
  gear: "bodyweight",
  supports: [],
  priorities: ["core"],
  load: "duration",
  labels: {
    name: ["Планка на предплечьях", "Forearm plank"],
    phases: [
      ["Удержание", "Hold"],
      ["Удержание", "Hold"],
    ],
    muscles: ["Прямая и косые мышцы живота", "Rectus abdominis and obliques"],
  },
  roles: {
    primary: ["rectusAbdominis", "obliques"],
    secondary: [],
    stabilizers: ["gluteusMaximus", "quadriceps", "serratusAnterior"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0,
  views: {
    curve: "freeRow",
    presets: presets(
      80,
      preset(180, "От ног", "Foot end"),
      preset(0, "От головы", "Head end"),
    ),
    lab: {
      ...standardLab,
      angles: [40, 80, 90, 125],
      quick: [0, 40, 80, 90, 125, 150, 180],
      elevation: 10,
      range: [0, 65],
      closeUp: false,
    },
  },
} satisfies Manifest;
