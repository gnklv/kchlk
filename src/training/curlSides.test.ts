import { expect, it } from "vitest";
import {
  emptyJournal,
  finish,
  validJournal,
  parseSet,
  type Journal,
} from "./log";
import { createDraftActions } from "./draftActions";
import { personalRecords } from "./personalRecords";
import { progress } from "./progress";
import { tracks } from "./trends";
import { loggedLoad } from "../programs/domain/recovery";
import {
  repeatDraft,
  previousResults,
  programSlots,
  repeatable,
} from "./repeatSession";
import { applyProgram, type ProgramCommand } from "../programs/domain/program";
import { weekOverview } from "../programs/weekOverview";
import { cycleInput, nextCycle } from "../programs/nextCycle";
import { emptyProfile } from "../profile/profile";
import { parseBackup, InvalidBackup } from "../platform/storage/backup";

const id = "dumbbellBicepsCurl";
const checked = { weight: "10", reps: "8", done: true };
function backup(journal: Journal) {
  return parseBackup(
    JSON.stringify({
      journal,
      format: "kchlk",
      version: 1,
      revision: 1,
      profileRevision: 0,
      profile: emptyProfile(),
      theme: "dark",
      locale: "en",
      createdAt: 1,
    }),
  ).journal;
}
function setup() {
  let j = emptyJournal(),
    seq = 0;
  const allocate = () => "curl" + ++seq;
  const actions = createDraftActions({
    read: () => j,
    createId: allocate,
    canEdit: () => true,
    publish(draft, live) {
      j = { ...j, draft, live };
    },
  });
  function run(cmd: ProgramCommand) {
    j = applyProgram(j, cmd, allocate, Date.now())!;
    expect(validJournal(j)).toBe(true);
  }
  function schedule(legacy: boolean) {
    run({
      kind: "save",
      input: {
        name: "Arms",
        days: [{ slots: [{ exerciseId: id, sets: 2, restSeconds: 60 }] }],
      },
    });
    const state = j.programs!;
    const version = state.versions[0]!;
    if (legacy) delete version.days[0]!.slots[0]!.sideBasis;
    const count = legacy ? 2 : 4;
    expect(weekOverview(version.days).attempts).toBe(count);
    run({ kind: "start", occurrenceId: state.occurrences[0]!.id });
    expect(j.draft[0]!.sets).toHaveLength(count);
    return j.draft[0]!;
  }
  return { actions, allocate, read: () => j, run, schedule };
}
it("requires an arm before checking a new set and separates records, load and repeats", () => {
  const { actions, read, allocate } = setup();
  const entry = actions.add(id)!;
  const first = read().draft[0]!.sets[0]!.setId;
  expect(parseSet(id, checked)).toBeNull();
  actions.update(entry, first, checked);
  expect(read().draft[0]!.sets[0]!.done).toBe(false);
  actions.update(entry, first, { ...checked, side: "left" });
  actions.append(entry);
  const second = read().draft[0]!.sets[1]!.setId;
  actions.update(entry, second, { ...checked, side: "right", weight: "12" });
  const j = read();
  expect(finish(j, Date.now())).toBe(true);
  const session = j.sessions[0]!;
  expect(
    personalRecords(j.sessions)
      .best.filter((r) => r.metric === "weight")
      .map((r) => [r.set.side, r.value]),
  ).toEqual([
    ["left", 10],
    ["right", 12],
  ]);
  expect(tracks(j).exercise.map((r) => r.side)).toEqual(["left", "right"]);
  const load = loggedLoad(session).get("bicepsBrachii")!;
  expect([load.left.sets, load.right.sets]).toEqual([1, 1]);
  expect(programSlots(session.entries.filter(repeatable))?.[0]?.sets).toBe(1);
  j.draft = repeatDraft(j, [entry], allocate)!;
  expect(j.draft[0]!.sets.map((s) => s.side)).toEqual(["left", "right"]);
  expect(previousResults(j).size).toBe(2);
  j.draft[0]!.sets[0]!.side = "right";
  expect(previousResults(j).size).toBe(1);
});
it("keeps old checked curls, supersets and drop sets without assigning an arm", () => {
  const { read, allocate } = setup();
  const j = read();
  j.draft = [
    {
      id,
      entryId: "old",
      sets: [
        { ...checked, setId: "a", pair: "b" },
        { ...checked, setId: "c" },
        { ...checked, setId: "d", drop: true, weight: "6" },
      ],
    },
    {
      id: "barbellSquat",
      entryId: "other",
      sets: [{ ...checked, setId: "b", pair: "a" }],
    },
  ];
  expect(backup(j).draft).toEqual(j.draft);
  expect(finish(j, Date.now())).toBe(true);
  j.sessions[0]!.id = "past";
  const saved = j.sessions[0]!.entries[0]!;
  saved.basis = "perDumbbell/both/1";
  expect(backup(j).sessions).toEqual(j.sessions);
  expect(progress(j, id)?.baseline).toBeUndefined();
  expect(personalRecords(j.sessions, id).best).toEqual([]);
  expect(loggedLoad(j.sessions[0]!).has("bicepsBrachii")).toBe(false);
  expect(tracks(j).exercise.some((t) => t.exercise === id)).toBe(false);
  j.draft = repeatDraft(j, ["old"], allocate)!;
  expect(j.draft[0]!.sets).toHaveLength(3);
  expect(previousResults(j).size).toBe(0);
  expect(j.draft[0]!.sets.every((s) => !s.side && !s.done)).toBe(true);
  expect(saved.sets.every((s) => !s.side)).toBe(true);
});
it("locks alternating arms in new programs and rejects inconsistent backups", () => {
  const { schedule, read, actions } = setup();
  const entry = schedule(false);
  const first = entry.sets[0]!;
  actions.update(entry.entryId, first.setId, { side: "right" });
  const j = backup(read());
  expect(j.draft[0]!.sets.map((s) => s.side)).toEqual([
    "left",
    "right",
    "left",
    "right",
  ]);
  j.draft[0]!.sets[0]!.side = "right";
  expect(() => backup(j)).toThrow(InvalidBackup);
});
it("binds user-selected arms in a running legacy day without doubling its next cycle", () => {
  const { schedule, read, actions, run } = setup();
  const e = schedule(true);
  actions.update(e.entryId, e.sets[0]!.setId, { ...checked, side: "left" });
  actions.update(e.entryId, e.sets[1]!.setId, { ...checked, side: "right" });
  const j = read();
  expect(backup(j).draft).toEqual(j.draft);
  expect(finish(j, Date.now())).toBe(true);
  expect(
    backup(j).programs!.occurrences[0]!.attempts!.map((a) => a.side),
  ).toEqual(["left", "right"]);
  const review = nextCycle(j.programs!, j.sessions)!;
  run({
    kind: "advance",
    cycle: review.cycle,
    baseId: review.active.revisionId,
    input: cycleInput(review, []),
  });
  run({ kind: "start", occurrenceId: read().programs!.occurrences.at(-1)!.id });
  expect(read().draft[0]!.sets).toHaveLength(2);
});
