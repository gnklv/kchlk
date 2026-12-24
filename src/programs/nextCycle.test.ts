import { retainCycleChoices } from "./presentation/reviewChoices";
import { variationHistory } from "./domain/variation";
import { ceilingLabel } from "../training/progressionLabels";
import { needsStation } from "../training/results";
import { repsOnly } from "../training/log";
import { progress } from "../training/progress";
import { vi, beforeEach, afterEach, it, expect } from "vitest";
import { emptyJournal, finish, validJournal } from "../training/log";
import {
  applyProgram,
  type ProgramCommand,
  type SlotInput,
} from "./domain/program";
import { emptyProfile } from "../profile/profile";
import {
  cycleVariation,
  nextCycle,
  cycleInput,
  cycleSelection,
  matchesDeload,
} from "./nextCycle";
import { checkProgramWrite } from "../platform/storage/programWrite";
import { sessionReport } from "./sessionReport";
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(1000);
});
afterEach(() => {
  vi.useRealTimers();
});

const slot: SlotInput = {
  exerciseId: "barbellBenchPress",
  sets: 2,
  min: 8,
  max: 12,
  targetRir: 2,
  restSeconds: 90,
};
function setup(change: Partial<SlotInput> = {}, count = 2) {
  let j = emptyJournal(),
    n = 0;
  const allocate = () => "id" + ++n;
  const run = (command: ProgramCommand) => {
    j = applyProgram(j, command, allocate, n)!;
    expect(validJournal(j)).toBe(true);
  };
  run({
    kind: "save",
    input: {
      name: "Test",
      days: [
        {
          slots: [
            { ...slot, ...change },
            {
              ...slot,
              exerciseId: "standingDumbbellHammerCurl",
              restSeconds: 170,
            },
          ],
        },
      ],
    },
  });
  const revisionId = j.programs!.versions[0]!.revisionId;
  const review = () => nextCycle(j.programs!, j.sessions)!;
  for (let i = 0; i < count; i++) {
    if (i) run({ kind: "repeat", revisionId });
    run({ kind: "start", occurrenceId: j.programs!.occurrences.at(-1)!.id });
    j.draft.forEach((entry, k) => {
      if (needsStation(entry.id)) entry.station = "A";
      entry.sets.forEach((s, index) =>
        Object.assign(s, {
          ...(s.seconds !== undefined
            ? { seconds: "25" }
            : {
                weight: repsOnly(entry.id) ? "" : "50",
                reps: k && index ? "7" : "10",
                rir: k && index ? 1 : 3,
              }),
          done: true,
          pain: false,
        }),
      );
    });
    expect(finish(j, Date.now() - (count - 1 - i) * 86400000)).toBe(true);
  }
  const rows = () => review().days[0]!.rows;
  return { j, review, rows, allocate, revisionId };
}
it("keeps the first cycle as a baseline and waits for a closed cycle", () => {
  expect(setup({}, 0).review()).toBeUndefined();
  expect(
    setup({}, 1)
      .rows()
      .map((r) => r.reason),
  ).toEqual(["first", "first"]);
});
it("selects suggestions per slot and never changes the original revision", () => {
  const { review, rows } = setup();
  expect(rows().map((r) => r.reason)).toEqual(["raise", "rest"]);
  const [first, second] = rows();
  expect(
    cycleInput(review(), [first!.slot.slotId]).days[0]!.slots.map((s) => [
      s.min,
      s.restSeconds,
    ]),
  ).toEqual([
    [9, 90],
    [8, 170],
  ]);
  expect(
    cycleInput(review(), [second!.slot.slotId]).days[0]!.slots[1]!.restSeconds,
  ).toBe(180);
  expect(cycleInput(review(), []).days).toEqual(review().active.days);
});
it.each([
  "pain",
  "reserve",
  "unknown",
  "weight",
  "basis",
  "partial",
  "skipped",
  "replaced",
  "missing",
  "changed",
] as const)("blocks a false increase after %s", (mode) => {
  const { j, rows } = setup();
  const entry = j.sessions[0]!.entries[0]!,
    set = entry.sets[0]!,
    day = j.programs!.occurrences.at(-1)!;
  switch (mode) {
    case "pain":
      j.sessions[1]!.entries[0]!.sets[0]!.pain = true;
      break;
    case "reserve":
      delete set.rir;
      break;
    case "unknown":
      delete set.pain;
      break;
    case "weight":
      set.weight = 60;
      break;
    case "basis":
      delete entry.basis;
      break;
    case "partial":
      day.status = "partial";
      break;
    case "skipped":
      day.status = "skipped";
      break;
    case "replaced":
      day.attempts![0]!.exerciseId = "dumbbellBenchPress";
      break;
    case "missing":
      j.sessions.shift();
      break;
    case "changed":
      set.rir = 1;
      break;
  }
  expect(["raise", "rest"]).not.toContain(rows()[0]!.reason);
});
it("checks pain outside the two cycles used for progression", () => {
  const { j, rows } = setup({}, 3);
  j.sessions[2]!.entries[0]!.sets[0]!.pain = true;
  expect(rows()[0]!.reason).toBe("pain");
  expect(rows()[1]!.reason).not.toBe("pain");
});
it("keeps cycle recommendations on the same gym machine", () => {
  const { j, rows } = setup({ exerciseId: "latPulldown" });
  for (const session of j.sessions)
    session.entries[0]!.gym = { id: "a", name: "A" };
  const review = (gymId: string) =>
    nextCycle(j.programs!, j.sessions, undefined, gymId)!.days[0]!.rows[0]!
      .reason;
  expect(rows()[0]!.reason).toBe("station");
  expect(review("b")).toBe("station");
  expect(review("a")).toBe("raise");
});
it("requires comparable stations, all sides and room in the range", () => {
  const machine = setup({ exerciseId: "latPulldown" });
  expect(machine.rows()[0]!.reason).toBe("raise");
  machine.j.sessions[0]!.entries[0]!.station = "B";
  expect(machine.rows()[0]!.reason).toBe("station");
  const row = setup({ exerciseId: "singleArmDumbbellRow" });
  expect(row.rows()[0]!.reason).toBe("raise");
  row.j.sessions[0]!.entries[0]!.sets[1]!.reps = 8;
  expect(row.rows()[0]!.reason).toBe("keep");
  expect(setup({ max: 8 }).rows()[0]!.reason).toBe("check");
});
it("atomically schedules a child revision, keeps old results and rejects stale or repeated submissions", () => {
  const { j, allocate, review, revisionId } = setup();
  const prior = structuredClone(j);
  const input = cycleInput(review(), [review().days[0]!.rows[0]!.slot.slotId]);
  const command = {
    kind: "advance",
    input,
    cycle: 2,
    baseId: revisionId,
  } as const;
  const result = applyProgram(j, command, allocate, 999)!;
  expect(j).toEqual(prior);
  expect(validJournal(result)).toBe(true);
  checkProgramWrite(j.programs, j.draft, {
    kind: "draft",
    draft: [],
    programs: result.programs,
  });
  expect(result.programs!.versions.at(-1)).toMatchObject({
    parentId: revisionId,
    version: 2,
    programId: review().active.programId,
  });
  expect(result.programs!.occurrences.map((o) => o.cycle)).toEqual([1, 2, 3]);
  expect(
    sessionReport(j.sessions[0]!, result.programs)!.rows[0]!.slot.min,
  ).toBe(8);
  expect(result.programs!.versions.at(-1)!.days[0]!.slots[0]!.min).toBe(9);
  expect(applyProgram(result, command, allocate, 1000)).toBeUndefined();
  expect(
    applyProgram(j, { ...command, cycle: 1 }, allocate, 1000),
  ).toBeUndefined();
  expect(
    applyProgram(j, { ...command, baseId: "old" }, allocate, 1000),
  ).toBeUndefined();
  const repeated = applyProgram(
    j,
    { kind: "repeat", revisionId },
    allocate,
    1000,
  )!;
  expect(repeated.programs!.versions).toHaveLength(1);
  expect(applyProgram(repeated, command, allocate, 1001)).toBeUndefined();
});

it.each([7, 27, 28, 120])(
  "uses one progression window across a %i-day gap",
  (days) => {
    const { j, rows } = setup();
    const now = new Date(2026, 11, 15, 12);
    vi.setSystemTime(now);
    j.sessions[0]!.finishedAt = now.getTime();
    j.sessions[1]!.finishedAt = new Date(2026, 11, 15 - days, 12).getTime();
    expect(rows().map((r) => r.reason)).toEqual(
      days >= 28 ? ["stale", "stale"] : ["raise", "rest"],
    );
    expect(progress(j, slot.exerciseId)?.action).toBe(
      days >= 28 ? "stale" : "raise",
    );
  },
);
it("suggests only a weight check at the ceiling and never changes the plan for it", () => {
  const { j, rows, review } = setup({ max: 10 });
  const row = rows()[0]!;
  expect(row.reason).toBe("check");
  expect(progress(j, slot.exerciseId)?.action).toBe("check");
  expect(cycleInput(review(), [row.slot.slotId])).toEqual(
    cycleInput(review(), []),
  );
});
it("retires old suggestions even when both sessions were close together", () => {
  const { rows, j } = setup();
  vi.setSystemTime(120 * 86400000);
  expect(rows().map((r) => r.reason)).toEqual(["stale", "stale"]);
  j.sessions[0]!.entries[0]!.sets[0]!.pain = true;
  expect(rows()[0]!.reason).toBe("pain");
});

it.each([true, false])(
  "keeps the weight reference when accepting the rep change is %s",
  (accept) => {
    const { j, rows, review, allocate, revisionId } = setup();
    const input = cycleInput(review(), accept ? [rows()[0]!.slot.slotId] : []);
    const advanced = applyProgram(
      j,
      { kind: "advance", input, cycle: 2, baseId: revisionId },
      allocate,
      500,
    )!;
    const running = applyProgram(
      advanced,
      {
        kind: "start",
        occurrenceId: advanced.programs!.occurrences.at(-1)!.id,
      },
      allocate,
      600,
    )!;
    expect(progress(running, slot.exerciseId, running.draft[0])?.action).toBe(
      "recovery",
    );
    vi.setSystemTime(Date.now() + 3 * 86400000);
    const result = progress(running, slot.exerciseId, running.draft[0]);
    expect(result).toMatchObject({
      baseline: 50,
      action: accept ? "range" : "raise",
      slot: { min: accept ? 9 : 8 },
    });
  },
);
it.each([10, 12])(
  "holds back on same-day cycles with a ceiling of %i",
  (max) => {
    const { j, rows, review } = setup({ max }, 3);
    const noon = new Date(2026, 2, 14, 12);
    vi.setSystemTime(noon);
    j.sessions[0]!.finishedAt = noon.getTime();
    j.sessions[1]!.finishedAt = new Date(2026, 2, 14, 8).getTime();
    j.sessions[2]!.finishedAt = new Date(2026, 2, 12, 8).getTime();
    expect(rows().map((r) => r.reason)).toEqual(["sameDay", "sameDay"]);
    expect(progress(j, slot.exerciseId)).toMatchObject({
      action: "sameDay",
      baseline: undefined,
    });
    expect(
      cycleInput(
        review(),
        rows().map((r) => r.slot.slotId),
      ),
    ).toEqual(cycleInput(review(), []));
    j.sessions[1]!.entries[0]!.sets[0]!.pain = true;
    expect(rows()[0]!.reason).toBe("pain");
  },
);
it("blocks tied timestamps and resumes after two fresh results", () => {
  const { j, rows } = setup({}, 3);
  const [last, prior, old] = j.sessions;
  old!.finishedAt = -120 * 86400000;
  prior!.finishedAt = last!.finishedAt;
  expect(rows()[0]!.reason).toBe("stale");
  prior!.finishedAt = -7 * 86400000;
  expect(rows()[0]!.reason).toBe("raise");
});

it("offers one fewer set only on confirmation and preserves rest guidance", () => {
  vi.setSystemTime(new Date(2025, 2, 15, 12));
  const { j, rows, review } = setup();
  j.sessions.forEach((s, i) => {
    s.finishedAt = Date.now() - (1 + i * 7) * 86400000;
    s.readiness = 2;
    s.entries[0]!.sets[1]!.rir = 1;
  });
  expect(rows().map((r) => r.reason)).toEqual(["reduce", "rest"]);
  const row = rows()[0]!;
  expect(row.evidence?.map((r) => r.readiness)).toEqual([2, 2]);
  expect(cycleInput(review(), [row.slot.slotId]).days[0]!.slots[0]!.sets).toBe(
    1,
  );
  expect(cycleInput(review(), []).days[0]!.slots[0]!.sets).toBe(2);
  const newer = structuredClone(j.sessions[0]!);
  delete newer.program;
  newer.id = "recent";
  newer.finishedAt = Date.now();
  newer.entries[0]!.sets[1]!.rir = 3;
  j.sessions.unshift(newer);
  expect(rows()[0]!.reason).toBe("keep");
  j.sessions.shift();
  delete j.sessions[0]!.readiness;
  expect(rows()[0]!.reason).toBe("keep");
});

function steady() {
  vi.setSystemTime(new Date(2025, 2, 25, 12));
  const result = setup({}, 4);
  result.j.sessions.forEach((s, i) => {
    s.finishedAt = new Date(2025, 2, 24 - i * 7, 12).getTime();
    s.entries[0]!.sets.forEach((set) => (set.reps = 8));
  });
  return result;
}
it("flags only four identical consecutive results with known reserve", () => {
  const { rows, j } = steady();
  expect(rows()[0]!.plateau).toEqual([
    "2025-03-03",
    "2025-03-10",
    "2025-03-17",
    "2025-03-24",
  ]);
  expect(rows()[1]!.plateau).toBeUndefined();
  j.sessions.pop();
  expect(rows()[0]!.plateau).toBeUndefined();
});
it.each([
  { rir: 4 },
  { rir: undefined },
  { reps: 9 },
  { weight: 55 },
  { pain: true },
  { pain: undefined },
])("withholds plateau for older changed feedback %j", (change) => {
  const { rows, j } = steady();
  Object.assign(j.sessions[2]!.entries[0]!.sets[0]!, change);
  expect(rows()[0]!.plateau).toBeUndefined();
});
it("rejects stale observations and same-day repeats", () => {
  const { rows, j } = steady();
  j.sessions[3]!.finishedAt = new Date(2025, 1, 25).getTime();
  expect(rows()[0]!.plateau).toBeUndefined();
  j.sessions[3]!.finishedAt = j.sessions[2]!.finishedAt - 1;
  expect(rows()[0]!.plateau).toBeUndefined();
});
it("separates a one-cycle cut from the same persistent edit", () => {
  const { j, review, allocate, baseId } = difficult();
  const r = review();
  const selected = r.deload.slice(0, 1);
  const input = cycleInput(r, selected);
  expect(matchesDeload(r, input, selected)).toBe(true);
  expect(matchesDeload(r, input)).toBe(false);
  const advance = { kind: "advance", input, baseId, cycle: r.cycle } as const;
  for (const temporary of [true, false]) {
    let next = applyProgram(
      j,
      temporary ? { ...advance, deload: true } : advance,
      allocate,
      Date.now(),
    )!;
    for (const o of next.programs!.occurrences.slice(-2))
      next = applyProgram(
        next,
        { kind: "skip", occurrenceId: o.id },
        allocate,
        Date.now(),
      )!;
    const after = nextCycle(next.programs!, next.sessions)!;
    expect(!!after.baseline).toBe(temporary);
    expect(after.active.days.map((d) => d.slots[0]!.sets)).toEqual([1, 2]);
  }
  input.days[1]!.slots[0]!.restSeconds += 30;
  expect(matchesDeload(r, input, selected)).toBe(false);
  expect(
    applyProgram(j, { ...advance, deload: true }, allocate, Date.now()),
  ).toBeUndefined();
});

function difficult(
  withHold = false,
  second: SlotInput["exerciseId"] = "barbellSquat",
  cycles = 2,
) {
  vi.setSystemTime(new Date(2025, 2, 25, 12));
  let j = emptyJournal(),
    seq = 0;
  const allocate = () => "block" + ++seq;
  const run = (cmd: ProgramCommand) => {
    j = applyProgram(j, cmd, allocate, Date.now())!;
    expect(validJournal(j)).toBe(true);
  };
  run({
    kind: "save",
    input: {
      name: "Training",
      blockWeeks: 6,
      days: [
        {
          slots: withHold
            ? [
                slot,
                {
                  exerciseId: "forearmPlank",
                  min: 15,
                  max: 25,
                  sets: 1,
                  restSeconds: 60,
                },
              ]
            : [slot],
        },
        { slots: [{ ...slot, exerciseId: second }] },
      ],
    },
  });
  const baseId = j.programs!.versions[0]!.revisionId;
  for (let k = 0; k < cycles; k++) {
    if (k) run({ kind: "repeat", revisionId: baseId });
    for (let d = 0; d < 2; d++) {
      run({
        kind: "start",
        occurrenceId: j.programs!.occurrences.find(
          (o) => o.status === "scheduled",
        )!.id,
      });
      if (j.draft[1])
        Object.assign(j.draft[1].sets[0]!, {
          seconds: "20",
          pain: false,
          done: true,
        });
      j.draft[0]!.sets.forEach((s) =>
        Object.assign(s, {
          weight: "55",
          reps: "9",
          rir: 1,
          pain: false,
          done: true,
        }),
      );
      expect(
        finish(
          j,
          new Date(2025, 2, 14 + 7 * (k + 2 - cycles) + d * 2, 12).getTime(),
        ),
      ).toBe(true);
      j.sessions[0]!.exertion = 9;
    }
  }
  return {
    j,
    baseId,
    allocate,
    review: () => nextCycle(j.programs!, j.sessions)!,
  };
}
it("saves a lighter revision with a link to the previous volume and keeps block dates", () => {
  const { j, baseId, allocate, review } = difficult();
  const r = review();
  expect(r.blockResults).toEqual({ completed: 0, partial: 0 });
  expect(r.deload).toHaveLength(2);
  const input = cycleInput(r, r.deload);
  expect(matchesDeload(r, input)).toBe(true);
  expect(matchesDeload(r, cycleInput(r, []))).toBe(false);
  let next = applyProgram(
    j,
    { kind: "advance", input, cycle: 2, baseId, deload: true },
    allocate,
    Date.now() + 86400000,
  )!;
  expect(validJournal(next)).toBe(true);
  expect(next.programs!.versions.at(-1)?.block).toEqual({
    start: "2025-03-25",
    weeks: 6,
  });
  expect(next.programs!.versions.at(-1)?.days[0]!.slots[0]!.sets).toBe(1);
  for (const o of next.programs!.occurrences.slice(-2))
    next = applyProgram(
      next,
      { kind: "skip", occurrenceId: o.id },
      allocate,
      Date.now(),
    )!;
  const after = nextCycle(next.programs!, next.sessions)!;
  expect(after.baseline?.days[0]!.slots[0]!.sets).toBe(2);
  expect(after.deload).toEqual([]);
});
it("requires separate workout dates and complete feedback for a grouped reduction", () => {
  const { j, review } = difficult();
  const last = j.sessions[0]!;
  const at = last.finishedAt;
  last.finishedAt = j.sessions[1]!.finishedAt + 1;
  expect(review().deload).toEqual([]);
  last.finishedAt = at;
  delete last.exertion;
  expect(review().deload).toEqual([]);
  last.exertion = 9;
  last.entries[0]!.sets[0]!.pain = true;
  expect(review().deload).toEqual([]);
});

it("counts only linked sessions inside the active block", () => {
  const { j, review } = difficult();
  j.programs!.versions[0]!.block = { start: "2025-03-17", weeks: 4 };
  expect(review().blockResults).toEqual({ completed: 2, partial: 0 });
  const day = j.programs!.occurrences.at(-1)!;
  day.status = "partial";
  j.sessions[0]!.program!.partial = true;
  expect(review().blockResults).toEqual({ completed: 1, partial: 1 });
  j.sessions[0]!.finishedAt = Date.now() + 86400000;
  expect(review().blockResults).toEqual({ completed: 1, partial: 0 });
});

it("preserves timed holds and requires comparable pain-free observations", () => {
  const { j, review } = difficult(true);
  expect(review().deload).toHaveLength(2);
  expect(cycleInput(review(), review().deload).days[0]!.slots[1]!.sets).toBe(1);
  const hold = j.sessions[1]!.entries[1]!.sets[0]!;
  delete hold.pain;
  expect(review().deload).toEqual([]);
  hold.pain = true;
  expect(review().deload).toEqual([]);
  hold.pain = false;
  j.sessions[3]!.program!.partial = true;
  expect(review().deload).toEqual([]);
});

it("tracks two bench slots independently while sharing pain flags", () => {
  const { j, review } = difficult(false, "barbellBenchPress", 4);
  for (const [i, s] of j.sessions.entries()) {
    delete s.exertion;
    for (const set of s.entries[0]!.sets) {
      set.weight = i % 2 ? 40 : 55;
      set.reps = 8;
      set.rir = 2;
    }
  }
  const flags = () => review().days.map((day) => !!day.rows[0]!.plateau);
  expect(flags()).toEqual([true, true]);
  j.sessions[4]!.entries[0]!.sets[0]!.rir = 3;
  expect(flags()).toEqual([true, false]);
  j.sessions[0]!.entries[0]!.sets[0]!.pain = true;
  expect(review().days.map((day) => day.rows[0]!.reason)).toEqual([
    "pain",
    "pain",
  ]);
});

function stableAccessory() {
  const data = steady();
  for (const session of data.j.sessions)
    for (const set of session.entries[1]!.sets) {
      set.reps = 8;
      set.rir = 2;
    }
  const offer = () =>
    cycleVariation(
      data.review(),
      emptyProfile().training,
      data.j.programs!,
      data.j.sessions,
      "2025-03-25",
      new Set(["standingBarbellBicepsCurl"]),
    );
  return { ...data, offer };
}
it("does not suggest undoing a previous swap, even for a favorite outside the log window", () => {
  const { j, offer, review } = stableAccessory();
  const active = review().active;
  const parent = structuredClone(active);
  parent.revisionId = "older";
  const previous = parent.days[0]!.slots[1]!;
  previous.exerciseId = "standingBarbellBicepsCurl";
  previous.slotId = "old-curl";
  active.version++;
  active.parentId = parent.revisionId;
  j.programs!.versions.unshift(parent);
  expect(offer()?.to).not.toBe(previous.exerciseId);
  active.block = { start: "2025-02-25", weeks: 4 };
  expect(offer()).toBeUndefined();
  const lookup = (today: string) =>
    variationHistory(active, j.programs!.versions, today)(0, 1);
  expect(lookup("2025-03-25").changedInBlock).toBe(true);
  expect(lookup("2025-04-22").changedInBlock).toBe(false);
  expect(lookup("2025-04-22").previous.has(previous.exerciseId)).toBe(true);
});

it("tracks two distinct former movements across renewals, dose changes and reordering", () => {
  const { review } = stableAccessory();
  const active = review().active;
  const changes = [
    "standingBarbellBicepsCurl",
    "inclineDumbbellBicepsCurl",
    "seatedEzBarPreacherCurl",
    "standingDumbbellHammerCurl",
  ] as const;
  const versions = changes.map((exerciseId, i) => {
    const v = structuredClone(active);
    v.version = i + 1;
    v.revisionId = String(i);
    if (i) v.parentId = String(i - 1);
    Object.assign(v.days[0]!.slots[1]!, { exerciseId, slotId: "curl-" + i });
    return v;
  });
  const last = structuredClone(versions.at(-1)!);
  last.parentId = last.revisionId;
  last.revisionId = "renewed";
  last.version++;
  last.block = { start: "2025-02-25", weeks: 4 };
  last.days[0]!.slots[1]!.sets = 3;
  last.days[0]!.slots.reverse();
  const lookup = () => variationHistory(last, versions, "2025-03-25")(0, 0);
  expect(lookup()).toEqual({
    previous: new Set([changes[1], changes[2]]),
    changedInBlock: false,
  });
  versions.at(-1)!.days[0]!.slots[0]!.slotId = "unrelated";
  expect(lookup().previous.size).toBe(0);
  versions.at(-1)!.days[0]!.slots[0]!.slotId = active.days[0]!.slots[0]!.slotId;
  versions.at(-1)!.programId = "different";
  expect(lookup().previous.size).toBe(0);
});

it("keeps the main lift and starts a separate slot when accepting a variation", () => {
  const { j, review, allocate, offer, revisionId } = stableAccessory();
  const change = offer()!;
  expect(change).toMatchObject({
    index: 1,
    to: "standingBarbellBicepsCurl",
    trigger: "plateau",
  });
  const prior = review().active;
  const input = cycleInput(review(), [], change);
  expect(input.days[0]!.slots[1]!.slotId).toBeUndefined();
  const advanced = applyProgram(
    j,
    { kind: "advance", baseId: revisionId, cycle: 4, input },
    allocate,
    Date.now(),
  )!;
  expect(validJournal(advanced)).toBe(true);
  const next = advanced.programs!.versions.at(-1)!;
  expect(next.days[0]!.slots[0]).toEqual(prior.days[0]!.slots[0]);
  expect(next.days[0]!.slots[1]!.slotId).not.toBe(
    prior.days[0]!.slots[1]!.slotId,
  );
  expect(advanced.programs!.versions[0]).toEqual(prior);
  expect(advanced.sessions).toEqual(j.sessions);
  const started = applyProgram(
    advanced,
    { kind: "start", occurrenceId: advanced.programs!.occurrences.at(-1)!.id },
    allocate,
    Date.now(),
  )!;
  expect(started.draft[1]!.sets.every((s) => s.weight === "")).toBe(true);
});
it("respects a protected block, pins and a deload", () => {
  const { j, offer, review, allocate, revisionId } = stableAccessory();
  const active = j.programs!.versions[0]!;
  active.block = { start: "2025-03-01", weeks: 4 };
  expect(offer()).toBeUndefined();
  active.block = { start: "2025-02-25", weeks: 4 };
  j.sessions.at(-1)!.entries[1]!.sets[0]!.reps = 9;
  expect(offer()?.trigger).toBe("block");
  active.deload = true;
  expect(offer()).toBeUndefined();
  delete active.deload;
  const input = cycleInput(review(), []);
  input.days[0]!.slots[1]!.pinned = true;
  const saved = applyProgram(
    j,
    { kind: "advance", baseId: revisionId, cycle: 4, input },
    allocate,
    Date.now(),
  )!;
  expect(validJournal(saved)).toBe(true);
  expect(saved.programs!.versions.at(-1)!.days[0]!.slots[1]!.pinned).toBe(true);
  active.days[0]!.slots[1]!.pinned = true;
  expect(offer()).toBeUndefined();
});

it.each([
  "forearmPlank",
  "forearmSidePlank",
  "pronatedPullUp",
  "assistedNeutralPullUp",
  "weightedPronatedPullUp",
  "singleArmDumbbellRow",
] as const)(
  "uses the same minimum for %s in history, cycle and accepted draft",
  (exerciseId) => {
    const timed =
      exerciseId === "forearmPlank" || exerciseId === "forearmSidePlank";
    const { j, rows, review, revisionId, allocate } = setup({
      exerciseId,
      ...(timed ? { min: 15, max: 30, targetRir: undefined } : {}),
    });
    const row = rows()[0]!;
    const expected = timed ? 20 : 9;
    expect(row.reason).toBe("raise");
    expect(progress(j, exerciseId)).toMatchObject({
      action: "raise",
      suggestedMin: expected,
    });
    const input = cycleInput(review(), [row.slot.slotId]);
    expect(input.days[0]!.slots[0]!.min).toBe(expected);
    const advanced = applyProgram(
      j,
      { kind: "advance", input, cycle: 2, baseId: revisionId },
      allocate,
      500,
    )!;
    const running = applyProgram(
      advanced,
      {
        kind: "start",
        occurrenceId: advanced.programs!.occurrences.at(-1)!.id,
      },
      allocate,
      600,
    )!;
    expect(validJournal(running)).toBe(true);
    const entry = running.draft[0]!;
    if (needsStation(exerciseId)) entry.station = "A";
    vi.setSystemTime(Date.now() + 3 * 86400000);
    const info = progress(running, exerciseId, entry)!;
    expect(info.action).toBe("range");
    expect(info.suggestedMin).toBeUndefined();
    expect(info.baseline).toBe(timed || repsOnly(exerciseId) ? undefined : 50);
  },
);
it("limits the hold increase to the shortest side across the two sessions", () => {
  const id = "forearmSidePlank";
  const { j, rows } = setup({
    exerciseId: id,
    min: 20,
    max: 30,
    targetRir: undefined,
  });
  const set = j.sessions[1]!.entries[0]!.sets[1]!;
  set.seconds = 22;
  expect(progress(j, id)?.suggestedMin).toBe(22);
  set.seconds = 20;
  expect(rows()[0]!.reason).toBe("keep");
  set.pain = undefined;
  expect(rows()[0]!.reason).toBe("feedback");
  set.pain = true;
  expect(progress(j, id)?.action).toBe("priorPain");
});
it("requires the weaker side to clear both repetitions and reserve", () => {
  const { j, rows } = setup({ exerciseId: "singleArmDumbbellRow" });
  const set = j.sessions[1]!.entries[0]!.sets[1]!;
  set.reps = 8;
  expect(rows()[0]!.reason).toBe("keep");
  set.reps = 10;
  set.rir = 1;
  expect(rows()[0]!.reason).toBe("keep");
  delete set.side;
  expect(rows()[0]!.reason).toBe("changed");
});
it("distinguishes zero assistance from a smaller counterweight and checks the station", () => {
  const id = "assistedParallelBarDip";
  const { j, rows } = setup({ exerciseId: id, max: 10 });
  expect(progress(j, id)).toMatchObject({ action: "check", baseline: 50 });
  expect(ceilingLabel(id, 50)).toContain("уменьшить противовес");
  for (const session of j.sessions)
    for (const set of session.entries[0]!.sets) set.assistanceKg = 0;
  expect(progress(j, id)).toMatchObject({ action: "check", baseline: 0 });
  expect(ceilingLabel(id, 0)).not.toContain("уменьшить");
  j.sessions[1]!.entries[0]!.sets[0]!.assistanceKg = 5;
  expect(rows()[0]!.reason).toBe("changed");
  j.sessions[1]!.entries[0]!.station = "B";
  expect(rows()[0]!.reason).toBe("station");
});

it.each([{ readiness: 2 }, { exertion: 8 }, { readiness: 1, exertion: 9 }])(
  "holds increases after repeated feedback %o without suppressing rest",
  (feedback) => {
    const { j, rows, review } = setup();
    Object.assign(j.sessions[0]!, feedback);
    expect(rows()[0]!.reason).toBe("raise");
    Object.assign(j.sessions[1]!, feedback);
    expect(rows().map((r) => r.reason)).toEqual(["hold", "rest"]);
    expect(progress(j, slot.exerciseId)).toMatchObject({
      action: "hold",
      baseline: undefined,
      suggestedMin: undefined,
    });
    expect(cycleInput(review(), [rows()[0]!.slot.slotId])).toEqual(
      cycleInput(review(), []),
    );
    Object.assign(j.sessions[0]!, { readiness: 3, exertion: 7 });
    expect(rows()[0]!.reason).toBe("raise");
    expect(progress(j, slot.exerciseId)?.action).toBe("raise");
  },
);
it.each([
  "forearmPlank",
  "pronatedPullUp",
  "assistedNeutralPullUp",
  "weightedPronatedPullUp",
  "singleArmDumbbellRow",
  "barbellBenchPress",
] as const)(
  "defers ceiling advice for %s and respects missing feedback and pain",
  (exerciseId) => {
    const { j, rows } = setup({
      exerciseId,
      ...(exerciseId === "forearmPlank"
        ? { min: 15, max: 25, targetRir: undefined }
        : { max: 10 }),
    });
    expect(rows()[0]!.reason).toBe("check");
    for (const s of j.sessions) s.exertion = 9;
    expect(rows()[0]!.reason).toBe("hold");
    expect(progress(j, exerciseId)?.action).toBe("hold");
    const set = j.sessions[0]!.entries[0]!.sets[0]!;
    delete set.pain;
    expect(rows()[0]!.reason).toBe("feedback");
    set.pain = true;
    expect(rows()[0]!.reason).toBe("pain");
    expect(progress(j, exerciseId)?.action).toBe("pain");
  },
);

// Two four-set movements, including preparation and the transition between them.
function timeReview(restSeconds = 100) {
  const { j } = setup();
  const review = nextCycle(j.programs!, j.sessions, undefined, undefined, {
    ...emptyProfile().training,
    minutes: 30,
  })!;
  const rows = review.days[0]!.rows;
  for (const row of rows) {
    row.reason = "rest";
    Object.assign(row.slot, { sets: 4, restSeconds });
  }
  return { review, rows, ids: rows.map((r) => r.slot.slotId) };
}

it("fits the combined selection per day, including transitions and rounding", () => {
  const { review, ids } = timeReview();
  const snapshot = structuredClone(review);
  for (const id of ids)
    expect(cycleSelection(review, [id]).blocked).toBe(false);
  const fit = cycleSelection(review, [...ids].reverse());
  expect(fit.days).toEqual([{ before: 28, after: 32, fitted: 30 }]);
  expect(fit.ids).toEqual([ids[0]]);
  expect(fit.deferred).toEqual(new Set([ids[1]]));
  expect(fit.preview.days[0]!.slots.map((s) => s.restSeconds)).toEqual([
    130, 130,
  ]);
  expect(fit.input.days[0]!.slots.map((s) => s.restSeconds)).toEqual([
    130, 100,
  ]);
  expect(cycleInput(review, ids)).toEqual(fit.input);
  expect(cycleSelection(review, fit.ids).blocked).toBe(false);
  expect(review).toEqual(snapshot);
  review.minuteLimit = undefined;
  expect(cycleInput(review, ids)).toEqual(fit.preview);
});
it("keeps a new minimum and full rest intervals when only one day is full", () => {
  const { review, rows, ids } = timeReview(120);
  rows[0]!.reason = "raise";
  const other = structuredClone(review.days[0]!);
  other.dayId = "short";
  for (const row of other.rows) {
    row.slot.slotId += "-other";
    row.slot.sets = 2;
    ids.push(row.slot.slotId);
  }
  review.days.push(other);
  const fit = cycleSelection(review, ids);
  expect(fit.days[0]).toEqual({ before: 30, after: 32, fitted: 30 });
  expect(fit.input.days[0]!.slots[0]!.min).toBe(9);
  expect(fit.input.days.map((d) => d.slots[1]!.restSeconds)).toEqual([
    120, 150,
  ]);
});
it("tries rest before an extra set and allows a reduction on an existing long day", () => {
  const { review, rows, ids } = timeReview(100);
  rows[0]!.reason = "addSet";
  expect(cycleSelection(review, ids).ids).toEqual([ids[1]]);
  for (const row of rows) row.slot.restSeconds = 160;
  rows[0]!.reason = "reduce";
  rows[1]!.reason = "keep";
  const fit = cycleSelection(review, [ids[0]!]);
  expect(fit.blocked).toBe(false);
  expect(fit.days[0]!.after).toBeGreaterThan(30);
  expect(fit.days[0]!.after).toBeLessThan(fit.days[0]!.before);
  rows[1]!.reason = "rest";
  expect(cycleSelection(review, [ids[1]!]).blocked).toBe(true);
});
it("rechecks the full day after a variation changes side count", () => {
  const { review, rows } = timeReview(120);
  rows[1]!.reason = "keep";
  const variation = {
    day: 0,
    index: 1,
    from: rows[1]!.slot.exerciseId,
    to: "singleArmDumbbellRow",
    trigger: "block",
    favorite: false,
    familiar: false,
  } as const;
  const fit = cycleSelection(review, [], variation);
  expect(fit.swap).toBeUndefined();
  expect(fit.blocked).toBe(true);
  expect(fit.input.days[0]!.slots[1]).toEqual(rows[1]!.slot);
  expect(fit.preview.days[0]!.slots[1]!.exerciseId).toBe(variation.to);
});

it("keeps valid cycle choices across fresh reads and drops only invalid proposals", () => {
  const { review } = setup();
  const previous = review();
  const ids = previous.days[0]!.rows.map((r) => r.slot.slotId);
  const current = review();
  expect(retainCycleChoices(previous, current, ids, false)).toEqual({
    accepted: ids,
    vary: false,
    invalidated: false,
  });
  current.days[0]!.rows[1]!.reviewRest = true;
  expect(retainCycleChoices(previous, current, ids, false)).toMatchObject({
    accepted: [ids[0]],
    invalidated: true,
  });
  current.days[0]!.dayId = "other-day";
  expect(retainCycleChoices(previous, current, ids, false).accepted).toEqual(
    [],
  );
});
it("does not transfer a swap to a different exercise when favorites change", () => {
  const { review } = setup();
  const current = review();
  const swap = {
    day: 0,
    index: 0,
    from: "barbellBenchPress",
    to: "dumbbellGobletSquat",
    trigger: "history",
    favorite: false,
    familiar: true,
  } as const;
  expect(
    retainCycleChoices(current, current, [], true, swap, {
      ...swap,
      favorite: true,
    }).vary,
  ).toBe(true);
  expect(
    retainCycleChoices(current, current, [], true, swap, {
      ...swap,
      to: "barbellSquat",
    }),
  ).toMatchObject({ vary: false, invalidated: true });
});
