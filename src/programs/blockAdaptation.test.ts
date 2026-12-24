import { volumeTrend } from "./blockAdaptation";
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
  cycleSelection,
  cycleVariation,
  matchesDeload,
  nextCycle,
} from "./nextCycle";
import { blockLog, type BlockLength } from "./domain/trainingBlock";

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

it("counts increases across block boundaries but never counts restoring a temporary reduction", () => {
  const { base, review, j } = simulate(4, [[{ ...bench, sets: 3 }, curl]]);
  const older = structuredClone(base);
  older.revisionId = "older";
  older.days[0]!.slots[0]!.sets = 2;
  base.parentId = older.revisionId;
  base.version = 2;
  j.programs!.versions.unshift(older);
  expect(review().volume).toMatchObject({
    initial: 4,
    current: 5,
    addedInBlock: true,
    atLimit: false,
  });
  expect(review().adjustment).toBeUndefined();
  older.block!.start = "2025-02-03";
  // The increase is in the first revision of the new block.
  expect(review().adjustment).toBeUndefined();
  const renewed = structuredClone(base);
  renewed.revisionId = "renewed";
  renewed.parentId = base.revisionId;
  renewed.version = 3;
  renewed.block!.start = "2025-03-31";
  const versions = [older, base, renewed];
  expect(volumeTrend(renewed, versions).addedInBlock).toBe(false);
  const light = structuredClone(renewed);
  light.version = 4;
  light.revisionId = "light";
  light.parentId = renewed.revisionId;
  light.deload = true;
  light.days[0]!.slots[0]!.sets = 2;
  const restored = {
    ...renewed,
    version: 5,
    revisionId: "restore",
    parentId: light.revisionId,
  };
  expect(volumeTrend(restored, [...versions, light, restored])).toMatchObject({
    addedInBlock: false,
    current: 5,
    initial: 4,
  });
});

it("retains the cumulative limit across rotations and resets on structural edits", () => {
  const { base, review, j } = simulate(4, [[{ ...bench, sets: 4 }, curl]]);
  const previous = structuredClone(base);
  previous.revisionId = "previous";
  previous.block!.start = "2025-02-03";
  previous.days[0]!.slots[0]!.sets = 2;
  previous.days[0]!.slots[1]!.slotId = "other";
  previous.days[0]!.slots[1]!.exerciseId = "standingBarbellBicepsCurl";
  base.parentId = previous.revisionId;
  base.version = 2;
  j.programs!.versions.unshift(previous);
  expect(review().volume.atLimit).toBe(true);
  expect(review().adjustment).toBeUndefined();
  previous.days[0]!.slots.pop();
  expect(review().volume.initial).toBe(6);
  expect(review().adjustment?.reason).toBe("addSet");
});

function lateDecline() {
  const { j, review, base } = simulate(4, [
    [bench, curl].map((s) => ({ ...s, sets: 4, restSeconds: 120 })),
  ]);
  for (const session of j.sessions)
    for (const entry of session.entries)
      Object.assign(entry.sets.at(-1)!, { reps: 7, rir: 0 });
  return {
    j,
    base,
    review: () => review({ ...preferences, minutes: 30 }),
    longer: review,
  };
}
it("trades a single set for rest only after three comparable declines and explicit acceptance", () => {
  const { review, longer, j } = lateDecline();
  const r = review();
  const rows = r.days[0]!.rows;
  expect(
    rows.filter((row) => row.restTrade).map((row) => row.slot.exerciseId),
  ).toEqual([curl.exerciseId]);
  const ids = rows.map((row) => row.slot.slotId);
  expect(cycleInput(r, []).days).toEqual(r.active.days);
  const fit = cycleSelection(r, ids);
  expect(fit.blocked).toBe(false);
  expect(fit.days[0]).toMatchObject({ before: 30, after: 30 });
  expect(fit.input.days[0]!.slots.map((s) => [s.sets, s.restSeconds])).toEqual([
    [4, 150],
    [3, 150],
  ]);
  expect(matchesDeload(r, fit.input, ids)).toBe(false);
  expect(longer().days[0]!.rows.some((row) => row.restTrade)).toBe(false);
  j.sessions[2]!.entries.forEach((e) => (e.sets[0]!.pain = undefined));
  expect(review().days[0]!.rows.some((row) => row.restTrade)).toBe(false);
});
it("requests manual review instead of repeatedly cutting volume on a constrained day", () => {
  const { j, base, review } = lateDecline();
  const original = structuredClone(base);
  original.revisionId = "old";
  original.days[0]!.slots[0]!.sets++;
  base.parentId = original.revisionId;
  base.version = 2;
  j.programs!.versions.unshift(original);
  const r = review();
  expect(r.days[0]!.rows.every((row) => row.reviewRest && !row.restTrade)).toBe(
    true,
  );
  expect(
    cycleInput(
      r,
      r.days[0]!.rows.map((row) => row.slot.slotId),
    ).days,
  ).toEqual(base.days);
});

it("pauses the rest trade after an improved result or a skipped cycle", () => {
  const { j, review } = lateDecline();
  const prior = j.sessions[2]!;
  for (const entry of prior.entries)
    Object.assign(entry.sets.at(-1)!, { reps: 8, rir: 2 });
  expect(review().days[0]!.rows.some((r) => r.restTrade)).toBe(false);
  for (const entry of prior.entries)
    Object.assign(entry.sets.at(-1)!, { reps: 7, rir: 0 });
  j.programs!.occurrences[0]!.status = "skipped";
  expect(review().days[0]!.rows.some((r) => r.restTrade)).toBe(false);
});

it("attributes a change to the correct day when both days use the same exercise", () => {
  const { review } = simulate(
    4,
    [[{ ...bench, sets: 3 }], [bench]],
    [0, 7, 14, 21],
  );
  vi.setSystemTime(date(28));
  const r = review();
  expect(r.adjustment?.day).toBe(2);
  const next = cycleSelection(r, [r.adjustment!.slot.slotId]);
  expect(next.preview.days.map((d) => d.slots[0]?.sets)).toEqual([3, 3]);
  expect(r.days.map((d) => d.rows[0]?.slot.sets)).toEqual([3, 2]);
});
it("counts only dated skips inside the block and never fills empty weeks", () => {
  const { j, base, allocate } = simulate(4, [[bench]], [0]);
  vi.setSystemTime(date(30));
  const state = j.programs!;
  const first = state.occurrences[0]!;
  for (const day of ["2025-03-30", "2025-03-31", undefined]) {
    state.occurrences.push({
      id: allocate(),
      revisionId: base.revisionId,
      dayId: first.dayId,
      cycle: state.occurrences.length + 1,
      status: "skipped",
      plannedDate: day ? { date: day, zone: "UTC" } : undefined,
    });
  }
  const log = blockLog(state, j.sessions, "2025-04-02")!;
  expect(log.skipped).toBe(1);
  expect(log.hasUndatedSkips).toBe(true);
  expect(log.workSets).toBe(2);
  expect(log.periods.map((p) => p.workSets)).toEqual([2, 0, 0, 0]);
});
