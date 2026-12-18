import { type Manifest, standardLab, preset, presets } from "./manifest";
export const benchDefaults = {
  family: "horizontalPress",
  group: "chest",
  priorities: ["chest"],
  labels: {
    phases: [
      ["Опускание", "Lowering"],
      ["Жим", "Pressing"],
    ],
    muscles: ["Грудь и трицепс", "Chest and triceps"],
  },
  roles: {
    primary: ["pectoralisMajor", "tricepsBrachii"],
    secondary: ["anteriorDeltoid"],
    stabilizers: ["rotatorCuff"],
  },
  preview: true,
  review: "pending",
  initialFraction: 0.64,
  views: {
    curve: "bench",
    tools: "bench",
    presets: presets(
      135,
      preset(180, "От головы", "Head end"),
      preset(0, "Сверху", "Overhead"),
    ),
    lab: {
      ...standardLab,
      angles: [0, 45, 135, 90],
      elevation: 12,
      range: [-50, 90],
      quick: [],
    },
  },
} as const satisfies Pick<
  Manifest,
  | "family"
  | "group"
  | "priorities"
  | "roles"
  | "views"
  | "preview"
  | "review"
  | "initialFraction"
> & { labels: Omit<Manifest["labels"], "name"> };

export const inclineViews = {
  ...benchDefaults.views,
  curve: "inclineBench",
  presets: presets(
    30,
    preset(180, "От головы", "Head end"),
    preset(0, "Сверху", "Overhead"),
  ),
  lab: {
    ...benchDefaults.views.lab,
    angles: [0, 135, 30, 90],
    elevation: 90 * (1 - 30 / 90) ** 3,
  },
} satisfies Manifest["views"];
