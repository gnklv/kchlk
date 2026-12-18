import { type Manifest, standardLab, presets } from "../manifest";
export default {
  slug: "shoulder-press",
  catalogOrder: 10,
  labOrder: 10,
  family: "verticalPress",
  group: "shoulders",
  gear: "dumbbell",
  supports: ["uprightBench"],
  priorities: ["shoulders"],
  load: "perDumbbell",
  labels: {
    name: ["Жим гантелей сидя", "Seated dumbbell shoulder press"],
    phases: [
      ["Жим вверх", "Pressing"],
      ["Опускание", "Lowering"],
    ],
    muscles: ["Дельты и трицепс", "Deltoids and triceps"],
  },
  roles: {
    primary: ["anteriorDeltoid", "middleDeltoid", "tricepsBrachii"],
    secondary: ["supraspinatus", "serratusAnterior", "trapezius"],
    stabilizers: ["remainingCuff", "abdominals", "erectorSpinae"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.44,
  views: {
    curve: "level",
    presets: presets(15),
    lab: {
      ...standardLab,
      angles: [0, 90, 15, 150],
      quick: [0, 15, 45, 65, 90, 125, 150, 180],
      elevation: 0,
      closeUp: false,
    },
  },
} satisfies Manifest;
