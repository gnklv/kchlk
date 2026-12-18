import { type Manifest, standardViews, standardLab } from "../manifest";
export default {
  slug: "squat",
  catalogOrder: 2,
  labOrder: 5,
  family: "squat",
  group: "legs",
  gear: "bar",
  supports: ["rack"],
  priorities: ["legs", "glutes"],
  load: "totalBarbell",
  labels: {
    name: ["Приседания со штангой", "Barbell squat"],
    phases: [
      ["Опускание", "Lowering"],
      ["Подъём", "Rising"],
    ],
    muscles: ["Бёдра и ягодицы", "Thighs and glutes"],
  },
  roles: {
    primary: ["quadriceps", "gluteusMaximus"],
    secondary: ["adductorMagnus"],
    stabilizers: ["erectorSpinae", "abdominals"],
  },
  preview: false,
  review: "pending",
  initialFraction: 0.64,
  views: { curve: "squat", presets: standardViews, lab: standardLab },
} satisfies Manifest;
