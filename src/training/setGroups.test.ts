import { expect, it } from "vitest";
import { createDraftActions } from "./draftActions";
import { emptyJournal, validJournal, finish } from "./log";
import { totals } from "./live";
import { repeatDraft } from "./repeatSession";
import { progress } from "./progress";
import { applyProgram, type ProgramCommand } from "../programs/domain/program";

function scenario() {
  let n = 0,
    j = emptyJournal();
  const allocate = () => "group" + ++n;
  const run = (command: ProgramCommand) => {
    j = applyProgram(j, command, allocate, Date.now())!;
    expect(validJournal(j)).toBe(true);
  };
  run({
    kind: "save",
    input: {
      name: "Upper",
      days: [
        {
          slots: [
            { exerciseId: "barbellBenchPress", sets: 2, restSeconds: 120 },
            {
              exerciseId: "standingDumbbellHammerCurl",
              sets: 2,
              restSeconds: 45,
            },
          ],
        },
      ],
    },
  });
  const occurrenceId = j.programs!.occurrences[0]!.id;
  run({ kind: "start", occurrenceId });
  const actions = createDraftActions({
    createId: allocate,
    read: () => j,
    canEdit: () => true,
    publish(draft, live) {
      j = { ...j, draft, live };
      expect(validJournal(j)).toBe(true);
    },
  });
  const a = j.draft[0]!.entryId,
    b = j.draft[1]!.entryId;
  const set = (id: string, i: number) =>
    j.draft.find((e) => e.entryId === id)!.sets[i]!;
  const check = (id: string, i: number, weight = "60") =>
    actions.update(id, set(id, i).setId, {
      done: true,
      weight,
      reps: "8",
      rir: 2,
      pain: false,
    });
  const pair = () => actions.group(a, { kind: "pair", partner: b });
  const drop = (i: number) =>
    actions.group(a, { kind: "drop", after: set(a, i).setId });
  return {
    read: () => j,
    actions,
    a,
    b,
    pair,
    drop,
    check,
    set,
    allocate,
    run,
    occurrenceId,
  };
}
it("switches immediately then uses the second planned rest and finishes without a timer", () => {
  const { a, b, read, pair, check, allocate } = scenario();
  expect(pair()).toBe(true);
  check(a, 0);
  expect(read().live?.entryId).toBe(b);
  expect(read().live?.rest).toBeUndefined();
  const before = Date.now();
  check(b, 0);
  expect(read().live?.entryId).toBe(a);
  expect(read().live?.rest?.endsAt).toBeGreaterThanOrEqual(before + 45000);
  expect(read().live?.rest?.endsAt).toBeLessThanOrEqual(Date.now() + 45000);
  check(a, 1);
  expect(read().live?.rest).toBeUndefined();
  check(b, 1);
  expect(read().live?.rest).toBeUndefined();
  const j = read();
  expect(finish(j, Date.now())).toBe(true);
  expect(validJournal(j)).toBe(true);
  expect(totals(j.sessions[0]!)).toMatchObject({ rounds: 2, sets: 4 });
  expect(progress(j, "barbellBenchPress")?.action).toBe("dose");
  const replay = repeatDraft(j, [b, a], allocate)!;
  expect(replay[0]!.sets[0]!.pair).toBe(replay[1]!.sets[0]!.setId);
  expect(repeatDraft(j, [a], allocate)![0]!.sets[0]!.pair).toBeUndefined();
});
it("links only matching rounds and keeps completed pairs when split", () => {
  const { a, b, pair, set, actions, check } = scenario();
  actions.append(a);
  pair();
  expect(set(a, 2).pair).toBeUndefined();
  check(a, 0);
  check(b, 0);
  expect(actions.group(b, { kind: "split" })).toBe(true);
  expect(set(a, 0).pair).toBe(set(b, 0).setId);
  expect(set(a, 1).pair).toBeUndefined();
  expect(set(b, 1).pair).toBeUndefined();
});
it("cleans deleted and partial pairs and rejects dangling references", () => {
  const { a, b, pair, actions, read, set, check } = scenario();
  pair();
  const copy = structuredClone(read());
  copy.draft[0]!.sets[0]!.pair = "invalid";
  expect(validJournal(copy)).toBe(false);
  actions.remove(a, set(a, 0).setId);
  expect(set(b, 0).pair).toBeUndefined();
  check(a, 0);
  const j = read();
  expect(finish(j, Date.now())).toBe(true);
  expect(j.sessions[0]!.entries[0]!.sets[0]!.pair).toBeUndefined();
  expect(j.sessions[0]!.program?.partial).toBe(true);
});
it("requires progressively lower positive weights, then uses the anchor rest", () => {
  const { a, drop, check, set, read, pair, allocate } = scenario();
  expect(drop(0)).toBe(true);
  expect(drop(1)).toBe(true);
  expect(pair()).toBe(false);
  check(a, 1, "40");
  expect(set(a, 1).done).toBe(false);
  check(a, 0);
  expect(read().live?.rest).toBeUndefined();
  for (const w of ["0", "60", "70"]) {
    check(a, 1, w);
    expect(set(a, 1).done).toBe(false);
  }
  check(a, 1, "45,5");
  expect(read().live?.rest).toBeUndefined();
  const before = Date.now();
  check(a, 2, "35");
  expect(read().live?.rest?.endsAt).toBeGreaterThanOrEqual(before + 120000);
  const j = read();
  finish(j, Date.now());
  expect(validJournal(j)).toBe(true);
  expect(j.sessions[0]!.program?.partial).toBe(true);
  expect(totals(j.sessions[0]!)).toMatchObject({ sets: 3, drops: 2 });
  expect(repeatDraft(j, [a], allocate)![0]!.sets[2]!.drop).toBe(true);
});
it("keeps group edits out of paused workouts and excludes warm-ups", () => {
  const { a, actions, pair, drop } = scenario();
  actions.control({ kind: "focus", entryId: a });
  actions.control({ kind: "pause" });
  expect(pair()).toBe(false);
  expect(drop(0)).toBe(false);
  actions.control({ kind: "resume" });
  actions.warmup(a, [{ weight: 20, reps: 5 }]);
  expect(pair()).toBe(false);
  expect(drop(0)).toBe(false);
});
it("removes pending links when replacing an exercise", () => {
  const { a, b, set, pair, run, occurrenceId } = scenario();
  pair();
  run({
    kind: "replace",
    entryId: a,
    occurrenceId,
    exerciseId: "dumbbellBenchPress",
  });
  expect(set(b, 0).pair).toBeUndefined();
});
it("keeps the completed base but removes its unfinished drop on replacement", () => {
  const { a, drop, run, check, read, occurrenceId } = scenario();
  drop(0);
  check(a, 0);
  run({
    kind: "replace",
    entryId: a,
    occurrenceId,
    exerciseId: "dumbbellBenchPress",
  });
  expect(read().draft[0]!.sets).toMatchObject([{ weight: "60", done: true }]);
  expect(read().draft[1]!.sets).toMatchObject([{ weight: "", done: false }]);
});
it("preserves checked drop stages and separately added work on the original exercise", () => {
  const { a, drop, run, check, read, actions, occurrenceId } = scenario();
  drop(0);
  check(a, 0);
  check(a, 1, "40");
  actions.append(a);
  const extra = read().draft[0]!.sets.at(-1)!;
  actions.update(a, extra.setId, { weight: "30" });
  run({
    kind: "replace",
    entryId: a,
    occurrenceId,
    exerciseId: "dumbbellBenchPress",
  });
  expect(read().draft[0]!.sets).toMatchObject([
    { weight: "60", done: true },
    { weight: "40", drop: true, done: true },
    { setId: extra.setId, weight: "30", done: false },
  ]);
  expect(read().draft[1]!.sets).toMatchObject([{ weight: "", done: false }]);
});
it("never transfers drop stages to a replacement", () => {
  const { a, drop, run, read, occurrenceId } = scenario();
  drop(0);
  run({
    kind: "replace",
    entryId: a,
    occurrenceId,
    exerciseId: "dumbbellBenchPress",
  });
  expect(read().draft[0]!.sets).toHaveLength(2);
  expect(read().draft[0]!.id).toBe("dumbbellBenchPress");
});

it("detaches an unfinished drop without losing entered measurements", () => {
  const { a, actions, set, drop } = scenario();
  drop(0);
  const setId = set(a, 1).setId;
  actions.update(a, setId, { weight: "40", reps: "8" });
  expect(actions.group(a, { kind: "detach", setId })).toBe(true);
  expect(set(a, 1)).toEqual({ setId, weight: "40", reps: "8", done: false });
});
it("keeps paired and drop work out of one-sided and assisted drop flows", () => {
  const { actions, a, set } = scenario();
  for (const id of [
    "singleArmCableLateralRaise",
    "assistedNeutralPullUp",
    "forearmPlank",
  ] as const) {
    const key = actions.add(id)!;
    expect(actions.group(key, { kind: "drop", after: set(key, 0).setId })).toBe(
      false,
    );
    if (id === "singleArmCableLateralRaise")
      expect(actions.group(a, { kind: "pair", partner: key })).toBe(false);
  }
});
