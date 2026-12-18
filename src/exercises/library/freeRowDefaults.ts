import { type Manifest, presets, standardLab } from "./manifest";
export function freeRowDefaults(angle: number) {
  return {
    family: "horizontalPull",
    group: "back",
    priorities: ["back"],
    preview: true,
    review: "pending",
    initialFraction: 0.68,
    roles: {
      primary: ["latissimusDorsi", "middleTrapezius", "rhomboids"],
      secondary: [
        "posteriorDeltoid",
        "teresMajor",
        "bicepsBrachii",
        "brachialis",
        "brachioradialis",
      ],
      stabilizers: ["rotatorCuff", "abdominals", "erectorSpinae"],
    },
    views: {
      curve: "freeRow",
      presets: presets(angle),
      lab: {
        ...standardLab,
        angles: [45, 90, angle, 165],
        elevation: 20,
        range: [0, 55],
        quick: [0, 45, 70, 90, angle, 145, 165, 180],
        closeUp: false,
      },
    },
  } as const satisfies Pick<
    Manifest,
    | "family"
    | "group"
    | "priorities"
    | "preview"
    | "review"
    | "initialFraction"
    | "roles"
    | "views"
  >;
}
