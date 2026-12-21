import { expect, it } from "vitest";
import {
  emptyProfile,
  type Capacity,
  type TrainingPreferences,
} from "../../profile/profile";
import type { Session } from "../../training/log";
import { basis } from "../../training/results";
import { starterOptions } from "../starterPrograms";
import { previewTrainingProgram } from "../previewTrainingProgram";
import { fromWeek } from "./fromWeek";
import { assessCapacity } from "./capacity";
import { starterHistory } from "./personalization";
import {
  rankReplacements,
  replacementContext,
  replacementPool,
} from "./replacements";

const today = "2025-01-28";
const prefs: TrainingPreferences = {
  ...emptyProfile().training,
  days: 2,
  gear: ["dumbbell", "bodyweight", "pullUpBar"],
};
const id = "pronatedPullUp";
const favorite = new Set([id] as const);
function foundation(
  capacity?: Capacity,
  sessions: Session[] = [],
  machine = false,
) {
  const p = { ...prefs, capacity, edition: "auto" as const };
  if (machine) p.gear = [...prefs.gear, "machine"];
  return starterOptions(p, sessions, [], undefined, today, [], favorite).find(
    (p) => p.id === "foundation",
  )!;
}
function logs(reps = 8, days = [25, 18]): Session[] {
  return days.map((day) => ({
    finishedAt: new Date(2025, 0, day, 12).getTime(),
    entries: [
      {
        entryId: String(day),
        id,
        basis: basis(id),
        sets: [1, 2].map((n) => ({
          setId: day + "-" + n,
          reps,
          weight: 0,
          pain: false,
          rir: 3,
        })),
      },
    ],
  }));
}
it("requires evidence for the exact grip and target, even for favorites", () => {
  expect(foundation().blocked).toBe(true);
  expect(foundation({ pronatedPullUp: 7 }).blocked).toBe(true);
  const fit = foundation({ pronatedPullUp: 8, forearmPlank: 10 });
  expect(fit.blocked).toBe(false);
  expect(fit.days[1]!.slots[1]).toMatchObject({ exerciseId: id, min: 8 });
  expect(fit.days[0]!.slots.at(-1)).toMatchObject({
    exerciseId: "forearmPlank",
    min: 10,
  });
  expect(foundation({ chinUp: 8 }).days[1]!.slots[1]!.exerciseId).toBe(
    "chinUp",
  );
  expect(foundation({ pronatedPullUp: 0 }, logs(12)).blocked).toBe(true);
  const zero = foundation({ pronatedPullUp: 9, forearmPlank: 0 });
  expect(zero.beyondCapacity).toContain("forearmPlank");
  expect(zero.blocked).toBe(true);
});
it("falls back to assistance only with the right machine", () => {
  const plan = foundation({ pronatedPullUp: 2 }, [], true);
  expect(plan.blocked).toBe(false);
  expect(plan.days[1]!.slots[1]!.exerciseId).toBe("assistedNeutralPullUp");
  const other = starterOptions(
    { ...prefs, gear: [...prefs.gear, "machine"], edition: "auto" },
    [],
    ["assistedPullUpStation"],
  ).find((p) => p.id === "foundation")!;
  expect(other.blocked).toBe(true);
});
it("checks every set in the two latest comparable sessions", () => {
  expect(foundation(undefined, logs()).blocked).toBe(false);
  for (const rows of [
    logs(7),
    logs(10, [27, 27]),
    logs(9, [26, 29]),
    logs(10, [25, -5]),
    logs(10, [26]),
  ])
    expect(foundation(undefined, rows).blocked).toBe(true);
  for (const change of [
    { pain: true },
    { pain: undefined },
    { rir: 1 },
    { reps: 2 },
  ]) {
    const rows = logs();
    Object.assign(rows[0]!.entries[0]!.sets[1]!, change);
    expect(foundation(undefined, rows).blocked).toBe(true);
  }
  const rows = logs();
  rows[0]!.entries[0]!.sets.pop();
  expect(foundation(undefined, rows).blocked).toBe(true);
  expect(
    foundation(
      { pronatedPullUp: 15 },
      logs().map((s) => {
        s.entries[0]!.sets[0]!.pain = true;
        return s;
      }),
    ).blocked,
  ).toBe(true);
});
it("does not infer added load ability or erase manual options", () => {
  const plan = foundation({ pronatedPullUp: 15, parallelBarDip: 0 });
  const extras = plan.days[0]!.extras;
  expect(
    extras.find((e) => e.slot.exerciseId === "weightedPronatedPullUp"),
  ).toMatchObject({ suggested: false, capacity: "unknown" });
  expect(
    extras.find((e) => e.slot.exerciseId === "parallelBarDip"),
  ).toMatchObject({ suggested: false, capacity: "below" });
  const recent = starterHistory(logs(), undefined, today);
  const slot = { exerciseId: id, sets: 3, min: 8 } as const;
  expect(assessCapacity(slot, undefined, recent)).toBe("unknown");
  const context = replacementContext(
    { favorites: [id], sessions: logs() },
    { ...prefs, capacity: { pronatedPullUp: 0 } },
    today,
  );
  const candidates = rankReplacements(
    replacementPool("chinUp"),
    context,
    [],
    prefs.gear,
    [],
    { ...slot, restSeconds: 90 },
  );
  expect(candidates.find((c) => c.id === id)?.checkCapacity).toBe(true);
});
it("applies the same profile boundary in the weekly engine and saves matched prescriptions", () => {
  const preview = (capacity: Capacity) =>
    previewTrainingProgram({
      preferences: { ...prefs, capacity },
      inventory: {
        dumbbell: "available",
        bodyweight: "available",
        flatBench: "available",
        pullUpBar: "available",
      },
    });
  expect(preview({ pronatedPullUp: 7 }).kind).toBe("blocked");
  const result = preview({ pronatedPullUp: 8, forearmPlank: 12 });
  if (result.kind !== "ready") throw Error(JSON.stringify(result));
  const week = fromWeek("Test", result.week)!;
  expect(week.days[1]!.slots[1]!.exerciseId).toBe(id);
  expect(week.days[0]!.slots.at(-1)!.min).toBe(12);
});

it("checks all nine menus without hiding manual exercises or changing the authored plans", () => {
  const p = {
    ...emptyProfile().training,
    minutes: 90 as const,
    capacity: {
      pronatedPullUp: 0,
      neutralGripPullUp: 0,
      chinUp: 0,
      pushUp: 0,
      hangingKneeRaise: 0,
      parallelBarDip: 0,
      forearmPlank: 0,
      forearmSidePlank: 0,
    },
  };
  const plans = starterOptions(
    { ...p, edition: "auto" },
    logs(),
    [],
    undefined,
    today,
    [],
    favorite,
  );
  expect(plans).toHaveLength(9);
  const manual = starterOptions({ ...p, edition: "original" }, []);
  expect(manual.find((plan) => plan.id === "foundation")!.blocked).toBe(false);
  for (const plan of plans) {
    if (plan.blocked) continue;
    for (const day of plan.days) {
      for (const slot of [
        ...day.slots,
        ...day.extras.filter((e) => e.suggested).map((e) => e.slot),
      ]) {
        expect(Object.keys(p.capacity)).not.toContain(slot.exerciseId);
        expect(slot.exerciseId).not.toMatch(/^weighted/);
      }
    }
  }
});
it("uses the shorter hold across both sides and rejects one-sided logs", () => {
  const sessions = logs().map((session) => ({
    ...session,
    entries: [
      {
        id: "forearmSidePlank" as const,
        entryId: "side",
        basis: basis("forearmSidePlank"),
        sets: (["left", "right", "left", "right"] as const).map((side, i) => ({
          side,
          seconds: side === "left" ? 10 : 20,
          pain: false,
          setId: String(i),
        })),
      },
    ],
  }));
  const minimum = () =>
    starterOptions(
      { ...emptyProfile().training, edition: "auto" },
      sessions,
      [],
      undefined,
      today,
    )
      .find((plan) => plan.id === "glutes")!
      .days[1]!.slots.find((s) => s.exerciseId === "forearmSidePlank")!.min;
  expect(minimum()).toBe(10);
  sessions[0]!.entries[0]!.sets.pop();
  expect(minimum()).toBe(15);
});
