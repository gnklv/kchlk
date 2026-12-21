import { assessCapacity, capacityFits } from "./capacity";
import { manifests, type ExerciseId } from "../../exercises/library";
import type { TrainingPreferences } from "../../profile/profile";
import { localDate, shiftDate } from "./calendar";
import { mismatch, type Sample } from "../../training/exerciseHistory";
import type { starterHistory } from "./personalization";
import {
  rankReplacements,
  replacementPool,
  type Support,
} from "./replacements";
import { automaticMatch } from "./selectionPolicy";
import type { SlotInput } from "./programState";
import type { LoadDay } from "./weeklyLoad";

export type Variation = {
  day: number;
  index: number;
  from: ExerciseId;
  to: ExerciseId;
  trigger: "history" | "plateau" | "block";
  favorite: boolean;
  familiar: boolean;
  last?: string;
};

export function mainMovement(id: ExerciseId, index: number) {
  const m = manifests[id];
  return (
    index === 0 ||
    (index === 1 &&
      [
        "horizontalPress",
        "verticalPress",
        "horizontalPull",
        "verticalPull",
        "hinge",
        "squat",
        "legPress",
        "supportedHipExtension",
        "lunge",
      ].includes(m.family)) ||
    [
      "barbellBenchPress",
      "barbellSquat",
      "conventionalBarbellDeadlift",
      "sumoBarbellDeadlift",
      "romanianBarbellDeadlift",
      "standingBarbellOverheadPress",
    ].includes(id)
  );
}

type Context = {
  recent: ReturnType<typeof starterHistory>;
  preferences: TrainingPreferences;
  favorites: Set<ExerciseId>;
  today: string;
  unavailable?: readonly Support[];
  sameGear?: boolean;
};
// Keep a change in load, repetitions or reserve visible for the next comparison.
function steadyWork(history: Sample[], today: string) {
  const [current, prior] = history;
  if (
    !current ||
    !prior ||
    current.time > Date.now() ||
    localDate(new Date(current.time)) > today ||
    localDate(new Date(current.time)) === localDate(new Date(prior.time)) ||
    !current.knownBasis ||
    !prior.knownBasis ||
    current.pain ||
    prior.pain ||
    mismatch(current, prior)
  )
    return false;
  return current.sets.every((set, i) => {
    const previous = prior.sets[i]!;
    return (
      set.pain === false &&
      previous.pain === false &&
      set.reps === previous.reps &&
      set.seconds === previous.seconds &&
      set.rir === previous.rir
    );
  });
}
export function suggestVariation(
  days: readonly LoadDay[],
  context: Context,
  triggerFor: (day: number, index: number) => Variation["trigger"] | undefined,
) {
  const { preferences, recent, favorites, today, unavailable } = context;
  const slots = days.flatMap((d) => d.slots);
  const used = slots.map((s) => s.exerciseId);
  const protectedIds = new Set(
    days.flatMap((day) =>
      day.slots
        .filter(
          (s, i) =>
            s.pinned ||
            mainMovement(s.exerciseId, i) ||
            (s.max ?? Infinity) <= 6,
        )
        .map((s) => s.exerciseId),
    ),
  );
  const cooldown = shiftDate(today, -7);
  const options: Variation[] = [];
  for (const [day, d] of days.entries())
    for (const [index, slot] of d.slots.entries()) {
      const from = slot.exerciseId;
      if (
        protectedIds.has(from) ||
        favorites.has(from) ||
        recent.pain.has(from) ||
        !recent.familiar(from) ||
        Object.keys(slot.credits ?? {}).length
      )
        continue;
      const trigger = triggerFor(day, index);
      if (!trigger || !steadyWork(recent.history(from), today)) continue;
      const candidates = rankReplacements(
        replacementPool(from),
        { ...recent, preferences, favorites },
        used,
        preferences.gear,
        unavailable,
      );
      for (const row of candidates) {
        const to = row.id;
        if (
          !automaticMatch(from, to) ||
          !capacityFits(
            assessCapacity(
              { ...slot, exerciseId: to },
              preferences.capacity,
              recent,
            ),
          ) ||
          (context.sameGear && row.gear !== manifests[from].gear)
        )
          continue;
        // A different variant starts a separate history. Do not churn back to last week's work.
        const sample = recent.history(to)[0];
        const last = sample && localDate(new Date(sample.time));
        if (last && last > cooldown) continue;
        if (
          preferences.priority !== "balanced" &&
          manifests[from].priorities.includes(preferences.priority) &&
          !row.priority
        )
          continue;
        options.push({
          day,
          index,
          from,
          to,
          trigger,
          favorite: row.favorite,
          familiar: row.familiar,
          last,
        });
      }
    }
  return options.sort(
    (a, b) =>
      Number(b.trigger === "plateau") - Number(a.trigger === "plateau") ||
      Number(b.favorite) - Number(a.favorite) ||
      Number(b.familiar) - Number(a.familiar) ||
      (a.last ?? "").localeCompare(b.last ?? ""),
  )[0];
}

// Only copy the prescription. Never inherit another exercise's ID, setup or credit.
export function variedSlot(slot: SlotInput, to: ExerciseId): SlotInput {
  const { sets, min, max, restSeconds, targetRir } = slot;
  return { exerciseId: to, sets, min, max, restSeconds, targetRir };
}
