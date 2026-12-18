import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "calf-raise",
  catalogOrder: 14,
  labOrder: 14,
  family: "plantarFlexion",
  group: "legs",
  gear: "machine",
  supports: ["calfStation"],
  priorities: ["legs"],
  load: "stack",
  labels: {
    name: ["Подъём на носки стоя в тренажёре", "Standing machine calf raise"],
    phases: [
      ["Подъём", "Raise"],
      ["Опускание", "Lower"],
    ],
    muscles: ["Икроножная и камбаловидная", "Gastrocnemius and soleus"],
  },
  roles: {
    primary: ["gastrocnemius", "soleus"],
    secondary: [],
    stabilizers: ["quadriceps", "abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.44,
  views: {
    curve: "level",
    presets: presets(135),
    lab: {
      ...standardLab,
      angles: [60, 90, 135, 180],
      quick: [0, 45, 60, 90, 120, 135, 180],
      closeUp: false,
    },
  },
} satisfies Manifest;
