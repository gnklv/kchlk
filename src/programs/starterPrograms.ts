import { needsStation } from "../training/results";
import { localDate } from "./domain/calendar";
import { starterHistory, volumeEvidence } from "./domain/personalization";
import type { ProgramState } from "./domain/programState";
import { starterMenu, type StarterEdition } from "./starterCatalog";
import { manifests, type ExerciseId } from "../exercises/library";
import type { TrainingPreferences } from "../profile/profile";
import type { Entry, Session } from "../training/log";
import type { SlotInput } from "./domain/programState";
import { estimateDay } from "./firstWeek";

import type { Support } from "./domain/replacements";
export type { Support };
function target(
  exerciseId: ExerciseId,
  p: TrainingPreferences,
  role: "lead" | "main" | "accessory",
): SlotInput {
  const hold = manifests[exerciseId].load === "duration";
  const regular = p.level === "regular",
    returning = p.level === "returning";
  const strength = p.goal === "strength",
    heavy =
      strength &&
      regular &&
      ["barbellBenchPress", "barbellSquat"].includes(exerciseId);
  const isolation = [
    "seatedMachineLegCurl",
    "standingCableHipAbduction",
    "dumbbellBicepsCurl",
    "standingBarbellBicepsCurl",
    "seatedMachineChestFly",
    "floorCrunch",
    "reverseCrunch",
    "seatedMachineHipAbduction",
    "standingDumbbellHammerCurl",
    "standingDumbbellCalfRaise",
  ].includes(exerciseId);
  const sets = returning
    ? 1
    : regular &&
        role === "lead" &&
        !hold &&
        !isolation &&
        p.goal !== "maintenance"
      ? 3
      : 2;
  const [min, max]: [number, number] = hold
    ? regular
      ? [20, 30]
      : [15, 25]
    : isolation
      ? [10, 15]
      : heavy
        ? [4, 6]
        : strength && !returning
          ? [6, 10]
          : [8, 12];
  return {
    exerciseId,
    sets,
    min,
    max,
    restSeconds:
      strength && !returning ? 180 : p.goal === "maintenance" ? 90 : 120,
    ...(hold
      ? {}
      : {
          targetRir: returning
            ? 4
            : !regular || p.goal === "maintenance" || role === "accessory"
              ? 3
              : 2,
        }),
  };
}

// Count training days, not sets or muscle credits. A fly is not a press.
const movementFamilies = {
  press: ["horizontalPress", "verticalPress"],
  pull: ["horizontalPull", "verticalPull"],
  knee: ["squat", "legPress", "lunge"],
  posterior: ["hinge", "supportedHipExtension", "kneeFlexion"],
} as const;
export function movementDays(days: readonly (readonly ExerciseId[])[]) {
  const families = days.map(
    (day) => new Set(day.map((id) => manifests[id].family)),
  );
  const count = (group: keyof typeof movementFamilies) =>
    families.filter((set) => movementFamilies[group].some((f) => set.has(f)))
      .length;
  return {
    press: count("press"),
    pull: count("pull"),
    knee: count("knee"),
    posterior: count("posterior"),
  };
}

export function starterOptions(
  p: TrainingPreferences & { edition?: StarterEdition },
  sessions: readonly Session[],
  unavailable: readonly Support[] = p.gym?.unavailable ?? [],
  programs?: ProgramState,
  today = localDate(new Date()),
  draft: readonly Entry[] = [],
) {
  const recent = starterHistory(sessions, programs, today, draft);
  return starterMenu(p.edition ?? "original")
    .map((plan) => {
      const ids = [...new Set(plan.days.flat())];
      const gear = [...new Set(ids.map((id) => manifests[id].gear))];
      const supports = [
        ...new Set(ids.flatMap((id) => manifests[id].supports)),
      ];
      const missing = gear.filter((g) => !p.gear.includes(g));
      const absent = supports.filter((s) => unavailable.includes(s));
      const pain = ids.filter((id) => recent.pain.has(id));
      const familiar = ids.filter(recent.familiar);
      const days = plan.days.map((day, i) => {
        const slots = day.map((id, j) => {
          if (j >= 2) return target(id, p, "accessory");
          const lead =
            plan.id === "glutes" ? i !== 1 && j === 0 : plan.id !== "express";
          return target(id, p, lead ? "lead" : "main");
        });
        const adjustments = slots.map((slot) => {
          if (recent.pain.has(slot.exerciseId)) return;
          const [current, prior] = recent.history(slot.exerciseId);
          if (needsStation(slot.exerciseId) && current?.gymId !== p.gym?.id)
            return;
          return volumeEvidence(slot, current, prior, today);
        });
        return { slots, adjustments, minutes: estimateDay(slots)!.minutes };
      });
      const minutes = Math.max(...days.map((d) => d.minutes));
      const distance = Math.abs(days.length - p.days);
      const emphasis = p.priority !== "balanced" && plan.focus === p.priority;
      const matches = ids.filter((id) =>
        manifests[id].priorities.some((tag) => tag === p.priority),
      ).length;
      const blocked =
        missing.length > 0 || pain.length > 0 || absent.length > 0;
      const specificStrength =
        p.goal === "strength" &&
        p.level === "regular" &&
        (plan.id === "bench" || plan.id === "barbell");
      return {
        ...plan,
        coverage: movementDays(plan.days),
        days,
        minutes,
        gear,
        supports,
        missing,
        absent,
        pain,
        blocked,
        distance,
        emphasis,
        matches,
        specificStrength,
        familiar,
        exerciseCount: ids.length,
      };
    })
    .sort(
      (a, b) =>
        Number(a.blocked) - Number(b.blocked) ||
        a.distance - b.distance ||
        Number(a.minutes > p.minutes) - Number(b.minutes > p.minutes) ||
        Number(b.emphasis) - Number(a.emphasis) ||
        Number(b.specificStrength) - Number(a.specificStrength) ||
        b.matches - a.matches ||
        Number(b.focus === "balanced") - Number(a.focus === "balanced") ||
        b.familiar.length / b.exerciseCount -
          a.familiar.length / a.exerciseCount,
    );
}

export function pressAlternative(
  plans: ReturnType<typeof starterOptions>,
  frequency: number,
  minutes: number,
) {
  return plans.find(
    (plan) =>
      !plan.blocked &&
      plan.days.length === frequency &&
      plan.minutes <= minutes &&
      plan.coverage.press > 0,
  );
}

export function starterPreview(
  plan: ReturnType<typeof starterOptions>[number],
  accepted: readonly string[],
) {
  return plan.days.map((day, i) => {
    const slots = day.slots.map((slot, j) =>
      day.adjustments[j] && !plan.blocked && accepted.includes(i + "-" + j)
        ? { ...slot, sets: slot.sets - 1 }
        : { ...slot },
    );
    return { slots, minutes: estimateDay(slots)!.minutes };
  });
}
