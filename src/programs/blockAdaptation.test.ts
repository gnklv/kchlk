import { starterOptions } from "./starterPrograms";
import { needsStation } from "../training/results";
import { repsOnly } from "../training/log";
import { it, expect, beforeEach, afterEach, vi } from "vitest";
import { emptyProfile, type TrainingPreferences } from "../profile/profile";
import { emptyJournal, finish, validJournal } from "../training/log";
import {
  applyProgram,
  type ProgramCommand,
  type SlotInput,
} from "./domain/program";
import {
  cycleInput,
  cycleVariation,
  matchesDeload,
  nextCycle,
} from "./nextCycle";
import type { BlockLength } from "./domain/trainingBlock";

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => vi.useRealTimers());
const preferences: TrainingPreferences = {
  ...emptyProfile().training,
  level: "regular",
  priority: "arms",
};
const bench: SlotInput = {
  exerciseId: "barbellBenchPress",
  sets: 2,
  min: 8,
  max: 12,
  restSeconds: 90,
  targetRir: 2,
};
const curl: SlotInput = { ...bench, exerciseId: "standingDumbbellHammerCurl" };
const date = (offset: number) => new Date(2025, 2, 3 + offset, 12);
function simulate(
  weeks: BlockLength = 4,
  days = [[bench, curl]],
  dates = [0, 7, 14],
) {
  vi.setSystemTime(date(0));
  let j = emptyJournal(),
    n = 0;
  const allocate = () => String(++n);
  function run(c: ProgramCommand) {
    j = applyProgram(j, c, allocate, Date.now())!;
    expect(validJournal(j)).toBe(true);
  }
  run({
    kind: "save",
    input: {
      name: "Test",
      days: days.map((slots) => ({ slots })),
      blockWeeks: weeks,
    },
  });
  const base = j.programs!.versions[0]!;
  for (const [i, start] of dates.entries()) {
    if (i) run({ kind: "repeat", revisionId: base.revisionId });
    for (const [day, o] of j
      .programs!.occurrences.filter((o) => o.status === "scheduled")
      .entries()) {
      vi.setSystemTime(date(start + day));
      run({ kind: "start", occurrenceId: o.id });
      j.readiness = 4;
      for (const [index, entry] of j.draft.entries()) {
        if (needsStation(entry.id)) entry.station = "A";
        const slot = days[day]![index]!;
        for (const s of entry.sets)
          Object.assign(s, {
            ...(s.seconds !== undefined
              ? { seconds: String(slot.min) }
              : {
                  weight: repsOnly(entry.id) ? "" : "20",
                  reps: String(slot.min),
                  rir: slot.targetRir! + 1,
                }),
            pain: false,
            done: true,
          });
      }
      expect(finish(j, Date.now())).toBe(true);
      j.sessions[0]!.exertion = 6;
    }
  }
  const review = (p = preferences) =>
    nextCycle(j.programs!, j.sessions, undefined, undefined, p)!;
  return { j, base: j.programs!.versions[0]!, review, allocate };
}
it.each([4, 6, 8] as const)(
  "offers one prioritized increase in a %i-week block, only on acceptance",
  (weeks) => {
    const { j, review, base, allocate } = simulate(weeks);
    const r = review();
    expect(r.blockWeeks?.map((w) => w.workSets)).toEqual([4, 4, 4]);
    expect(r.adjustment?.observations.map((o) => o.week)).toEqual([1, 2, 3]);
    expect(r.days[0]!.rows.map((row) => row.reason)).toEqual([
      "keep",
      "addSet",
    ]);
    expect(
      cycleVariation(
        r,
        preferences,
        j.programs!,
        j.sessions,
        "2025-03-17",
        new Set(),
      ),
    ).toBeUndefined();
    const input = cycleInput(r, [r.adjustment!.slot.slotId]);
    expect(cycleInput(r, []).days[0]!.slots[1]!.sets).toBe(2);
    expect(input.days[0]!.slots[1]).toEqual({ ...r.adjustment!.slot, sets: 3 });
    expect(matchesDeload(r, input)).toBe(false);
    const next = applyProgram(
      j,
      { kind: "advance", cycle: 3, baseId: base.revisionId, input },
      allocate,
      Date.now(),
    )!;
    expect(validJournal(next)).toBe(true);
    expect(next.programs!.versions.at(-1)!.block).toEqual(base.block);
    expect(next.programs!.versions[0]).toEqual(base);
    expect(next.sessions).toEqual(j.sessions);
  },
);
it("prioritizes sustained strain across mixed ratings and supports a reversible deload", () => {
  const { j, review, base, allocate } = simulate();
  for (const s of j.sessions) s.entries[0]!.sets[1]!.rir = 1;
  j.sessions[0]!.exertion = 9;
  j.sessions[2]!.readiness = 2;
  const r = review();
  expect(r.adjustment).toMatchObject({ reason: "reduce", slot: bench });
  expect(r.days[0]!.rows[0]!.evidence).toBeUndefined();
  const selected = [r.adjustment!.slot.slotId];
  const input = cycleInput(r, selected);
  expect(matchesDeload(r, input, selected)).toBe(true);
  const next = applyProgram(
    j,
    { kind: "advance", cycle: 3, baseId: base.revisionId, input, deload: true },
    allocate,
    Date.now(),
  )!;
  expect(validJournal(next)).toBe(true);
  expect(next.programs!.versions.at(-1)!.days[0]!.slots[0]!.sets).toBe(1);
  expect(next.programs!.versions.at(-1)!.parentId).toBe(base.revisionId);
  j.sessions[0]!.exertion = 6;
  expect(review().adjustment).toBeUndefined();
});
it.each([
  [0, 1, 2],
  [0, 7, 8],
  [0, 7, 21],
  [14, 21, 28],
])("requires consecutive block weeks starting at %i, %i, %i", (a, b, c) => {
  expect(simulate(4, [[bench]], [a, b, c]).review().adjustment).toBeUndefined();
});
it.each([
  { weight: 15 },
  { rir: 2 },
  { pain: undefined },
  { pain: true },
  { reps: 9 },
])("respects older evidence %j", (change) => {
  const { j, review } = simulate(4, [[bench]]);
  Object.assign(j.sessions[2]!.entries[0]!.sets[0]!, change);
  expect(review().adjustment).toBeUndefined();
});
it("requires recovery, complete history and a matching goal", () => {
  const { j, review } = simulate(4, [[bench]]);
  expect(
    review({ ...preferences, level: "beginner" }).adjustment,
  ).toBeUndefined();
  expect(
    review({ ...preferences, goal: "strength" }).adjustment,
  ).toBeUndefined();
  j.sessions[1]!.readiness = undefined;
  expect(review().adjustment).toBeUndefined();
  j.sessions[1]!.readiness = 5;
  vi.setSystemTime(date(22));
  expect(review().adjustment).toBeUndefined();
});
it("checks both time and weekly recovery before adding a set", () => {
  const { review } = simulate(4, [[{ ...bench, restSeconds: 900 }]]);
  expect(review({ ...preferences, minutes: 30 }).adjustment).toBeUndefined();
  expect(review().adjustment?.reason).toBe("addSet");
  const crowded = simulate(4, [[bench], [bench], [bench], [bench]]);
  expect(crowded.review().adjustment).toBeUndefined();
});

it("keeps volume steady when a different exercise misses its minimum", () => {
  const { j, review } = simulate();
  j.sessions[0]!.entries[0]!.sets[0]!.reps = 6;
  expect(review().adjustment).toBeUndefined();
});
it("separates a renewed block and ignores partial or unlinked records", () => {
  const { j, base, review } = simulate();
  base.block!.start = "2025-03-10";
  expect(review().blockResults?.completed).toBe(2);
  expect(review().adjustment).toBeUndefined();
  base.block!.start = "2025-03-03";
  j.sessions[2]!.program!.partial = true;
  j.programs!.occurrences[0]!.status = "partial";
  expect(review().blockResults?.partial).toBe(1);
  expect(review().adjustment).toBeUndefined();
  j.sessions[2]!.program!.revisionId = "other";
  expect(review().blockResults?.partial).toBe(0);
  expect(review().adjustment).toBeUndefined();
});
it("reviews all nine Auto routines after three calendar weeks", () => {
  const plans = starterOptions(
    { ...preferences, minutes: 90, edition: "auto" },
    [],
  );
  expect(plans).toHaveLength(9);
  let increased = 0;
  for (const plan of plans) {
    const { review } = simulate(
      6,
      plan.days.map((d) => d.slots),
    );
    const r = review({ ...preferences, minutes: 90 });
    expect(r.blockResults?.completed).toBe(plan.days.length * 3);
    expect(r.blockWeeks?.map((w) => w.completed)).toEqual([
      plan.days.length,
      plan.days.length,
      plan.days.length,
    ]);
    const additions = r.days.flatMap((d) =>
      d.rows.filter((row) => row.reason === "addSet"),
    );
    expect(additions.length).toBeLessThanOrEqual(1);
    increased += additions.length;
  }
  expect(increased).toBeGreaterThan(0);
});
