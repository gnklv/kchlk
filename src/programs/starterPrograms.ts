import { assessCapacity, capacityFits, holdMinimum } from "./domain/capacity";
import { objectiveFor } from "./domain/catalogPolicy";
import { mainMovement, suggestVariation, variedSlot } from "./domain/variation";
import { rankWeek, type Addition } from "./domain/rankWeek";
import { recentLoad, weeklyLoad } from "./domain/weeklyLoad";
import { availableCandidate, automaticMatch } from "./domain/selectionPolicy";
import { needsStation } from "../training/results";
import { localDate } from "./domain/calendar";
import { starterHistory, volumeEvidence } from "./domain/personalization";
import type { ProgramState } from "./domain/programState";
import { starterMenu, type StarterEdition } from "./starterCatalog";
import { catalogIds, manifests, type ExerciseId } from "../exercises/library";
import type { TrainingPreferences } from "../profile/profile";
import type { Entry, Session } from "../training/log";
import type { SlotInput } from "./domain/programState";
import { estimateDay } from "./firstWeek";

import {
  replacementPool,
  rankReplacements,
  type Support,
} from "./domain/replacements";
export type { Support };
function target(
  exerciseId: ExerciseId,
  p: TrainingPreferences,
  role: "lead" | "main" | "accessory",
  recent?: ReturnType<typeof starterHistory>,
): SlotInput {
  const hold = manifests[exerciseId].load === "duration";
  const regular = p.level === "regular",
    returning = p.level === "returning";
  const strength = p.goal === "strength",
    heavy =
      strength &&
      role !== "accessory" &&
      regular &&
      ["barbellBenchPress", "barbellSquat"].includes(exerciseId);
  const isolation = ![
    "horizontalPress",
    "verticalPress",
    "horizontalPull",
    "verticalPull",
    "hinge",
    "squat",
    "stepUp",
    "lunge",
    "supportedHipExtension",
    "legPress",
    "dip",
  ].includes(manifests[exerciseId].family);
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
    min:
      recent && hold
        ? holdMinimum(
            exerciseId,
            min,
            p.capacity,
            recent.demonstrated(exerciseId, sets, 0),
          )
        : min,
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

function roleFor(planId: string, day: number, index: number) {
  if (index >= 2) return "accessory";
  const lead =
    planId === "glutes" ? day !== 1 && index === 0 : planId !== "express";
  return lead ? "lead" : "main";
}

function autoDay(
  dayIndex: number,
  day: readonly ExerciseId[],
  planId: string,
  main: ReadonlySet<ExerciseId>,
  p: TrainingPreferences,
  recent: ReturnType<typeof starterHistory>,
  unavailable: readonly Support[],
  favorites: Set<ExerciseId>,
) {
  const used = [...day];
  const context = {
    ...recent,
    preferences: p,
    favorites,
  };
  return day.map((id, index) => {
    if (
      recent.pain.has(id) ||
      (["barbell", "bench"].includes(planId) &&
        ["barbellBenchPress", "barbellSquat"].includes(id))
    )
      return id;
    const m = manifests[id];
    const available =
      p.gear.includes(m.gear) &&
      !m.supports.some((s) => unavailable.includes(s));
    if (available && (main.has(id) || recent.familiar(id) || favorites.has(id)))
      return id;
    const match = rankReplacements(
      replacementPool(id),
      context,
      used,
      p.gear,
      unavailable,
    ).find(
      (r) =>
        automaticMatch(id, r.id) &&
        (!available || r.familiar || r.favorite) &&
        (!["pair", "split", "barbell", "stations"].includes(planId) ||
          r.gear === m.gear),
    );
    // A fresh routine can use another load mode. Never transfer a saved slot or its kilograms.
    let choice = match?.id;
    if (
      !choice &&
      !available &&
      !["pair", "split", "barbell", "stations"].includes(planId)
    ) {
      const objective = objectiveFor(id);
      const alternatives: ExerciseId[] =
        objective === "verticalPull"
          ? [
              "pronatedPullUp",
              "neutralGripPullUp",
              "chinUp",
              "assistedNeutralPullUp",
            ]
          : objective === "flatPress"
            ? ["pushUp"]
            : [];
      choice = alternatives
        .filter(
          (other) =>
            availableCandidate(
              other,
              { gear: p.gear, unavailable, pain: recent.pain },
              used,
            ) &&
            capacityFits(
              assessCapacity(
                target(other, p, roleFor(planId, dayIndex, index)),
                p.capacity,
                recent,
              ),
            ),
        )
        .sort((a, b) => Number(favorites.has(b)) - Number(favorites.has(a)))[0];
    }
    if (!choice) return id;
    used.push(choice);
    return choice;
  });
}

function additions(
  day: readonly ExerciseId[],
  slots: SlotInput[],
  p: TrainingPreferences,
  recent: ReturnType<typeof starterHistory>,
  unavailable: readonly Support[],
  favorites: Set<ExerciseId>,
  planId: string,
): Addition[] {
  const families = new Set(day.map((id) => manifests[id].family));
  const groups = new Set(day.map((id) => manifests[id].group));
  const filter = { gear: p.gear, pain: recent.pain, unavailable };
  return catalogIds.flatMap((id) => {
    const m = manifests[id];
    if (!availableCandidate(id, filter, day)) return [];
    const slot = target(id, p, "accessory", recent);
    const capacity = assessCapacity(slot, p.capacity, recent);
    const minutes = estimateDay([...slots, slot])!.minutes;
    if (minutes > p.minutes) return [];
    const familiar = recent.familiar(id);
    const priority =
      p.priority !== "balanced" &&
      m.priorities.some((tag) => tag === p.priority);
    return [
      {
        slot,
        minutes,
        familiar,
        priority,
        novel: !families.has(m.family),
        related: groups.has(m.group),
        advanced: !capacityFits(capacity),
        capacity,
        favorite: favorites.has(id),
        outsideKit:
          (["pair", "split"].includes(planId) && m.gear !== "dumbbell") ||
          (planId === "barbell" && m.gear !== "bar") ||
          (planId === "stations" && m.gear !== "machine" && m.gear !== "cable"),
      },
    ];
  });
}
export function starterOptions(
  p: TrainingPreferences & { edition?: StarterEdition },
  sessions: readonly Session[],
  unavailable: readonly Support[] = p.gym?.unavailable ?? [],
  programs?: ProgramState,
  today = localDate(new Date()),
  draft: readonly Entry[] = [],
  favorites = new Set<ExerciseId>(),
) {
  const recent = starterHistory(sessions, programs, today, draft);
  const history = recentLoad(today, sessions, programs);
  const ranked = starterMenu(p.edition ?? "original")
    .map((plan) => {
      const auto = p.edition === "auto";
      const main = new Set(
        plan.days.flatMap((day) => day.filter(mainMovement)),
      );
      const schedule = auto
        ? plan.days.map((day, i) =>
            autoDay(i, day, plan.id, main, p, recent, unavailable, favorites),
          )
        : plan.days;
      const adapted = schedule.some((day, i) =>
        day.some((id, j) => id !== plan.days[i]![j]),
      );
      const ids = [...new Set(schedule.flat())];
      const gear = [...new Set(ids.map((id) => manifests[id].gear))];
      const supports = [
        ...new Set(ids.flatMap((id) => manifests[id].supports)),
      ];
      const missing = gear.filter((g) => !p.gear.includes(g));
      const absent = supports.filter((s) => unavailable.includes(s));
      const pain = ids.filter((id) => recent.pain.has(id));
      const familiar = ids.filter(recent.familiar);
      const days = schedule.map((day, i) => {
        const slots = day.map((id, j) =>
          target(id, p, roleFor(plan.id, i, j), auto ? recent : undefined),
        );
        const adjustments = slots.map((slot) => {
          if (recent.pain.has(slot.exerciseId)) return;
          const [current, prior] = recent.history(slot.exerciseId);
          if (needsStation(slot.exerciseId) && current?.gymId !== p.gym?.id)
            return;
          return volumeEvidence(slot, current, prior, today);
        });
        return {
          slots,
          adjustments,
          abilities: slots.map((slot) =>
            auto ? assessCapacity(slot, p.capacity, recent) : "open",
          ),
          minutes: estimateDay(slots)!.minutes,
        };
      });
      const minutes = Math.max(...days.map((d) => d.minutes));
      const distance = Math.abs(days.length - p.days);
      const emphasis = p.priority !== "balanced" && plan.focus === p.priority;
      const matches = ids.filter((id) =>
        manifests[id].priorities.some((tag) => tag === p.priority),
      ).length;
      const beyondCapacity = auto
        ? [
            ...new Set(
              days.flatMap((day) =>
                day.slots
                  .filter((_, j) => !capacityFits(day.abilities[j]!))
                  .map((slot) => slot.exerciseId),
              ),
            ),
          ]
        : [];
      const blocked =
        beyondCapacity.length > 0 ||
        missing.length > 0 ||
        pain.length > 0 ||
        absent.length > 0;
      const specificStrength =
        p.goal === "strength" &&
        p.level === "regular" &&
        (plan.id === "bench" || plan.id === "barbell");
      return {
        ...plan,
        history,
        conflicts: auto ? weeklyLoad(days, history).conflicts.length : 0,
        adapted,
        note: adapted ? undefined : plan.note,
        coverage: movementDays(schedule),
        days,
        minutes,
        gear,
        supports,
        missing,
        absent,
        pain,
        blocked,
        beyondCapacity,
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
        a.conflicts - b.conflicts ||
        Number(b.emphasis) - Number(a.emphasis) ||
        Number(b.specificStrength) - Number(a.specificStrength) ||
        b.matches - a.matches ||
        Number(b.focus === "balanced") - Number(a.focus === "balanced") ||
        b.familiar.length / b.exerciseCount -
          a.familiar.length / a.exerciseCount ||
        (p.edition === "auto"
          ? a.minutes - b.minutes ||
            Number(!!b.coverage.press) - Number(!!a.coverage.press)
          : 0),
    );
  // Preserve one card per routine. Never change the stored routine in place.
  return ranked
    .filter((row, i) => ranked.findIndex((r) => r.id === row.id) === i)
    .map((plan) => {
      const pools = plan.days.map(({ slots }) =>
        p.edition === "auto" && !plan.blocked
          ? additions(
              slots.map((s) => s.exerciseId),
              slots,
              p,
              recent,
              unavailable,
              favorites,
              plan.id,
            )
          : [],
      );
      const ranked = rankWeek(plan.days, pools, history);
      const variation =
        p.edition === "auto" && !plan.blocked && sessions.length >= 2
          ? suggestVariation(
              plan.days,
              {
                recent,
                preferences: p,
                today,
                unavailable,
                favorites,
                sameGear: ["pair", "split", "barbell", "stations"].includes(
                  plan.id,
                ),
              },
              (day, index) =>
                plan.days[day]!.adjustments[index] ? undefined : "history",
            )
          : undefined;
      return {
        ...plan,
        variation,
        days: plan.days.map((day, i) => ({ ...day, extras: ranked[i]! })),
      };
    });
}

type StarterCards = ReturnType<typeof starterOptions>;

// Prefer one change. If that fails, show the shortest longer plan with
// a schedule or equipment change. All changes stay local to the preview.
export function starterMatch(
  preferences: TrainingPreferences,
  cards: StarterCards,
  rerank: (p: TrainingPreferences) => StarterCards,
) {
  const fits = (card: StarterCards[number]) =>
    !card.blocked && card.minutes <= preferences.minutes;
  const exact = cards.find((c) => !c.distance && fits(c));
  if (exact) return { kind: "exact" as const, plan: exact, preferences };
  const frequencies = new Set(
    cards.filter((c) => c.distance && fits(c)).map((c) => c.days.length),
  );
  for (const days of [...frequencies].sort(
    (a, b) =>
      Math.abs(a - preferences.days) - Math.abs(b - preferences.days) || a - b,
  )) {
    const next = { ...preferences, days };
    const plan = rerank(next).find((c) => !c.distance && fits(c));
    if (plan) return { kind: "frequency" as const, plan, preferences: next };
  }
  const shortest = (plans: StarterCards) =>
    plans
      .filter((c) => !c.distance && !c.blocked)
      .sort((a, b) => a.minutes - b.minutes)[0];
  const longer = shortest(cards);
  const alternatives: {
    kind: "combined";
    plan: StarterCards[number];
    preferences: TrainingPreferences;
    gear?: TrainingPreferences["gear"][number];
  }[] = [];
  for (const gear of [
    "dumbbell",
    "machine",
    "bar",
    "cable",
    "bodyweight",
    "pullUpBar",
  ] as const) {
    if (preferences.gear.includes(gear)) continue;
    const next = { ...preferences, gear: [...preferences.gear, gear] };
    const menu = rerank(next).filter((c) => c.gear.includes(gear));
    const plan = menu.find((c) => !c.distance && fits(c)) ?? shortest(menu);
    if (plan && !fits(plan)) {
      alternatives.push({ kind: "combined", gear, plan, preferences: next });
      continue;
    }
    if (plan) return { kind: "gear" as const, gear, plan, preferences: next };
  }
  if (longer) return { kind: "time" as const, plan: longer, preferences };
  for (const days of new Set(
    cards.filter((c) => !c.blocked && c.distance).map((c) => c.days.length),
  )) {
    const next = { ...preferences, days };
    const plan = shortest(rerank(next));
    if (plan) alternatives.push({ kind: "combined", plan, preferences: next });
  }
  return alternatives.sort(
    (a, b) =>
      Number(!!a.gear) - Number(!!b.gear) || a.plan.minutes - b.plan.minutes,
  )[0];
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
  extras: Partial<Record<number, ExerciseId>> = {},
  vary = false,
) {
  return plan.days.map((day, i) => {
    const slots = day.slots.map((slot, j) =>
      day.adjustments[j] && !plan.blocked && accepted.includes(i + "-" + j)
        ? { ...slot, sets: slot.sets - 1 }
        : { ...slot },
    );
    const change = vary ? plan.variation : undefined;
    if (change?.day === i)
      slots[change.index] = variedSlot(slots[change.index]!, change.to);
    const extra = day.extras.find((e) => e.slot.exerciseId === extras[i]);
    if (extra && !plan.blocked && extra.slot.exerciseId !== change?.to)
      slots.push({ ...extra.slot });
    return { slots, minutes: estimateDay(slots)!.minutes };
  });
}
