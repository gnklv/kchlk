import { assessCapacity, capacityFits } from "./capacity";
import { weeklyLoad, type LoadDay, type RecentLoad } from "./weeklyLoad";
import {
  catalogIds,
  manifests,
  type ExerciseId,
} from "../../exercises/library";
import type { Gear, Manifest } from "../../exercises/library/manifest";
import type { TrainingPreferences } from "../../profile/profile";
import type { Journal } from "../../training/log";
import { replacementDecision } from "./catalogPolicy";
import { automaticMatch, availableCandidate } from "./selectionPolicy";
import { starterHistory } from "./personalization";

export type Support = Manifest["supports"][number];
export function replacementPool(source: ExerciseId) {
  const original = manifests[source];
  return catalogIds
    .filter((id) => replacementDecision(source, id) === "eligible")
    .flatMap((id) => {
      const variant = manifests[id];
      const primary = original.roles.primary.filter((m) =>
        variant.roles.primary.some((other) => m === other),
      );
      return primary.length
        ? [
            {
              id,
              primary,
              lost: original.roles.primary.filter((m) => !primary.includes(m)),
              exact:
                primary.length === original.roles.primary.length &&
                primary.length === variant.roles.primary.length,
              gear: variant.gear,
              supports: variant.supports,
              sameLoad: original.load === variant.load,
            },
          ]
        : [];
    });
}

export function replacementContext(
  journal: Pick<Journal, "favorites" | "programs" | "sessions"> &
    Partial<Pick<Journal, "draft">>,
  preferences: TrainingPreferences,
  today: string,
) {
  const { pain, familiar, demonstrated } = starterHistory(
    journal.sessions,
    journal.programs,
    today,
    journal.draft,
  );
  return {
    preferences,
    pain,
    familiar,
    demonstrated,
    favorites: new Set(journal.favorites),
  };
}
export function rankReplacements(
  pool: ReturnType<typeof replacementPool>,
  context: ReturnType<typeof replacementContext>,
  used: readonly string[],
  gear: readonly Gear[] = context.preferences.gear,
  unavailable: readonly Support[] = context.preferences.gym?.unavailable ?? [],
  dose?: LoadDay["slots"][number],
) {
  const { pain, familiar, favorites, preferences } = context;
  const filter = { pain, gear, unavailable };
  const rows = pool.filter((row) => availableCandidate(row.id, filter, used));
  return rows
    .map((row) => ({
      ...row,
      checkCapacity: !capacityFits(
        assessCapacity(
          { ...dose, sets: dose?.sets ?? 1, exerciseId: row.id },
          preferences.capacity,
          context,
        ),
      ),
      favorite: favorites.has(row.id),
      familiar: familiar(row.id),
      priority:
        preferences.priority !== "balanced" &&
        manifests[row.id].priorities.some((p) => p === preferences.priority),
    }))
    .sort(
      (a, b) =>
        Number(a.checkCapacity) - Number(b.checkCapacity) ||
        b.primary.length - a.primary.length ||
        Number(b.exact) - Number(a.exact) ||
        Number(b.priority) - Number(a.priority) ||
        Number(b.favorite) - Number(a.favorite) ||
        Number(b.familiar) - Number(a.familiar) ||
        Number(b.sameLoad) - Number(a.sameLoad),
    );
}

export type ReplacementSchedule = {
  days: LoadDay[];
  day: number;
  index: number;
  history: RecentLoad;
};
export function reviewReplacements(
  source: ExerciseId,
  ranked: ReturnType<typeof rankReplacements>,
  schedule?: ReplacementSchedule,
) {
  const current = schedule?.days[schedule.day]?.slots[schedule.index];
  const other =
    schedule &&
    weeklyLoad(
      schedule.days.map((day, i) =>
        i === schedule.day
          ? { slots: day.slots.filter((_, j) => j !== schedule.index) }
          : day,
      ),
      schedule.history,
    );
  return ranked
    .map((r) => ({
      ...r,
      broader: !automaticMatch(source, r.id),
      overlap:
        schedule &&
        current &&
        other?.impact(schedule.day, { ...current, exerciseId: r.id }).overlap,
    }))
    .sort(
      (a, b) =>
        Number(!!a.overlap) - Number(!!b.overlap) ||
        Number(a.broader) - Number(b.broader),
    );
}
