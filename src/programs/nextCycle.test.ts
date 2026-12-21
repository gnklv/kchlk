import { progress } from "../training/progress";
import { vi, beforeEach, afterEach, it, expect } from "vitest";
import { emptyJournal, finish, validJournal } from "../training/log";
import {
  applyProgram,
  type ProgramCommand,
  type SlotInput,
} from "./domain/program";
import { nextCycle, cycleInput } from "./nextCycle";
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
            { ...slot, exerciseId: "dumbbellBicepsCurl", restSeconds: 170 },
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
      if (entry.id === "latPulldown") entry.station = "A";
      entry.sets.forEach((s, index) =>
        Object.assign(s, {
          weight: "50",
          reps: k && index ? "7" : "10",
          done: true,
          pain: false,
          rir: k && index ? 1 : 3,
        }),
      );
    });
    expect(finish(j, n)).toBe(true);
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
      days >= 28 ? "stale" : "range",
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
    const result = progress(running, slot.exerciseId, running.draft[0]);
    expect(result).toMatchObject({
      baseline: 50,
      action: "range",
      slot: { min: accept ? 9 : 8 },
    });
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
