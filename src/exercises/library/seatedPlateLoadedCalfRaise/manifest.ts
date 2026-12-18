import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "seated-calf-raise",
  catalogOrder: 40,
  labOrder: 40,
  family: "plantarFlexion",
  group: "legs",
  gear: "machine",
  supports: ["seatedCalfStation"],
  priorities: ["legs"],
  load: "plates",
  labels: {
    name: [
      "Подъём на носки сидя в тренажёре",
      "Seated plate-loaded calf raise",
    ],
    phases: [
      ["Подъём пяток", "Heel raise"],
      ["Опускание", "Lowering"],
    ],
    muscles: ["Камбаловидная и икроножная", "Soleus and gastrocnemius"],
  },
  roles: {
    primary: ["soleus"],
    secondary: ["gastrocnemius"],
    stabilizers: ["abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.78,
  views: {
    curve: "legExtension",
    presets: presets(125),
    lab: {
      ...standardLab,
      angles: [45, 90, 125, 155],
      quick: [0, 45, 75, 90, 125, 155, 180],
      elevation: 8,
      closeUp: false,
    },
  },
} satisfies Manifest;
